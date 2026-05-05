import { Injectable, Logger, OnApplicationShutdown } from '@nestjs/common';
import { ChannelWrapper } from 'amqp-connection-manager';
import { Channel, ConsumeMessage } from 'amqplib';
import { AnyEventEnvelope } from '@app/contracts';
import { RabbitMqConnectionService } from './rabbitmq-connection.service';
import {
  ConsumerSubscription,
  QueueBindingDefinition,
} from './types';

const DEFAULT_MAX_ATTEMPTS = 3;
const CHAT_EVENTS_EXCHANGE = 'chat.events';
const CHAT_EVENTS_DLX = 'chat.events.dlx';

/**
 * Consumer infra with the four properties the spec asks for:
 *
 *  - manual ack (noAck=false): nothing is removed from the queue until the
 *    handler succeeds.
 *  - per-message retry: on handler error we republish the same envelope back
 *    to the same queue with `attempt + 1` and small exponential backoff.
 *    After `maxAttempts` we publish to the dead-letter exchange and ack the
 *    original so the queue does not grow unbounded.
 *  - dispatch by envelope.type: a single queue can carry several event types;
 *    the right handler is picked by `subscriptions[i].type === envelope.type`.
 *  - structured logs on every success and failure.
 */
@Injectable()
export class RabbitMqConsumerService implements OnApplicationShutdown {
  private readonly logger = new Logger(RabbitMqConsumerService.name);
  private readonly channels: ChannelWrapper[] = [];

  constructor(private readonly connectionService: RabbitMqConnectionService) {}

  /**
   * Bind a queue, set up the handlers and start consuming.
   * Idempotent: queue/binding asserts are safe to re-run on reconnect.
   */
  registerQueue(
    binding: QueueBindingDefinition,
    subscriptions: ConsumerSubscription[],
  ): void {
    const channel = this.connectionService.getConnection().createChannel({
      json: false,
      setup: async (ch: Channel) => {
        await ch.assertExchange(binding.exchange, 'topic', { durable: true });
        await ch.assertExchange(CHAT_EVENTS_DLX, 'fanout', { durable: true });

        await ch.assertQueue(binding.queue, {
          durable: true,
          deadLetterExchange: binding.deadLetterExchange ?? CHAT_EVENTS_DLX,
        });

        for (const rk of binding.routingKeys) {
          await ch.bindQueue(binding.queue, binding.exchange, rk);
        }

        await ch.prefetch(10);

        await ch.consume(
          binding.queue,
          (msg) => {
            if (!msg) return;
            void this.handleMessage(
              ch,
              msg,
              binding,
              subscriptions,
            );
          },
          { noAck: false },
        );

        this.logger.log(
          `Consuming queue=${binding.queue} bindings=[${binding.routingKeys.join(',')}]`,
        );
      },
    });

    this.channels.push(channel);
  }

  private async handleMessage(
    ch: Channel,
    msg: ConsumeMessage,
    binding: QueueBindingDefinition,
    subscriptions: ConsumerSubscription[],
  ): Promise<void> {
    const maxAttempts = binding.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
    let envelope: AnyEventEnvelope;

    try {
      envelope = JSON.parse(msg.content.toString('utf8')) as AnyEventEnvelope;
    } catch (err) {
      this.logger.error(
        `Malformed JSON on queue=${binding.queue}: ${(err as Error).message}. Routing to DLQ.`,
      );
      ch.publish(CHAT_EVENTS_DLX, '', msg.content, {
        headers: { 'x-failure-reason': 'invalid-json', ...msg.properties.headers },
      });
      ch.ack(msg);
      return;
    }

    const handler = subscriptions.find((s) => s.type === envelope.type)?.handler;
    if (!handler) {
      this.logger.warn(
        `No handler for type=${envelope.type} on queue=${binding.queue}. Acking and dropping.`,
      );
      ch.ack(msg);
      return;
    }

    const attempt = envelope.attempt ?? 0;
    try {
      await handler(envelope, msg);
      this.logger.log(
        `OK queue=${binding.queue} type=${envelope.type} eventId=${envelope.eventId} attempt=${attempt}`,
      );
      ch.ack(msg);
    } catch (err) {
      const reason = (err as Error).message;
      const nextAttempt = attempt + 1;

      if (nextAttempt >= maxAttempts) {
        this.logger.error(
          `FAIL queue=${binding.queue} type=${envelope.type} eventId=${envelope.eventId} attempt=${nextAttempt} → DLQ. Reason: ${reason}`,
        );
        ch.publish(CHAT_EVENTS_DLX, '', msg.content, {
          headers: {
            ...msg.properties.headers,
            'x-failure-reason': reason,
            'x-final-attempt': nextAttempt,
          },
          persistent: true,
        });
        ch.ack(msg);
        return;
      }

      this.logger.warn(
        `RETRY queue=${binding.queue} type=${envelope.type} eventId=${envelope.eventId} attempt=${nextAttempt}/${maxAttempts}. Reason: ${reason}`,
      );

      const retryEnvelope: AnyEventEnvelope = {
        ...envelope,
        attempt: nextAttempt,
      };

      const delayMs = 200 * Math.pow(2, attempt);
      setTimeout(() => {
        try {
          ch.publish(
            binding.exchange,
            this.firstRoutingKey(binding),
            Buffer.from(JSON.stringify(retryEnvelope)),
            {
              persistent: true,
              contentType: 'application/json',
              messageId: retryEnvelope.eventId,
              headers: {
                'x-event-type': retryEnvelope.type,
                'x-event-version': retryEnvelope.version,
                'x-attempt': nextAttempt,
              },
            },
          );
          ch.ack(msg);
        } catch (republishErr) {
          this.logger.error(
            `Failed to republish for retry eventId=${envelope.eventId}: ${(republishErr as Error).message}. Will nack with requeue.`,
          );
          ch.nack(msg, false, true);
        }
      }, delayMs);
    }
  }

  private firstRoutingKey(binding: QueueBindingDefinition): string {
    if (binding.routingKeys.length === 0) {
      // Fallback for retries on queues without an explicit routing key.
      return CHAT_EVENTS_EXCHANGE;
    }
    return binding.routingKeys[0];
  }

  async onApplicationShutdown(): Promise<void> {
    await Promise.all(
      this.channels.map((c) =>
        c.close().catch((e) =>
          this.logger.warn(`Error closing consumer channel: ${(e as Error).message}`),
        ),
      ),
    );
  }
}
