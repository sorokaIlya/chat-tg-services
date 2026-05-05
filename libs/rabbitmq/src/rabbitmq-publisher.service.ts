import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ChannelWrapper } from 'amqp-connection-manager';
import { ConfirmChannel } from 'amqplib';
import {
  AnyEventEnvelope,
  EventEnvelope,
} from '@app/contracts';
import { RabbitMqConnectionService } from './rabbitmq-connection.service';
import { PublishOptions } from './types';

const CHAT_EVENTS_EXCHANGE = 'chat.events';

/**
 * Publisher with two production-grade properties:
 *
 *  1. Publisher confirms — `json: true` + `ConfirmChannel`. `publish()` returns
 *     a Promise that resolves only after RabbitMQ acks the message.
 *  2. Reconnect-safe — amqp-connection-manager buffers `publish()` calls while
 *     the broker is unreachable and flushes them after reconnect, so a 5-second
 *     RabbitMQ blip does not lose any events.
 *
 * On top of that we do explicit exponential backoff on confirm failures
 * (e.g. unrouted message, channel error) so transient hiccups do not bubble
 * up to the HTTP request.
 */
@Injectable()
export class RabbitMqPublisherService implements OnModuleInit {
  private readonly logger = new Logger(RabbitMqPublisherService.name);
  private channel!: ChannelWrapper;
  private static readonly MAX_ATTEMPTS = 4;
  private static readonly BASE_DELAY_MS = 100;

  constructor(private readonly connectionService: RabbitMqConnectionService) {}

  onModuleInit(): void {
    this.channel = this.connectionService.getConnection().createChannel({
      json: true,
      setup: async (ch: ConfirmChannel) => {
        // Ensure the exchange we publish to actually exists even if this app
        // boots before the consumer side. This is idempotent.
        await ch.assertExchange(CHAT_EVENTS_EXCHANGE, 'topic', { durable: true });
      },
    });
  }

  async publish<TEnvelope extends AnyEventEnvelope>(
    envelope: TEnvelope,
    options: PublishOptions,
  ): Promise<void> {
    const exchange = options.exchange ?? CHAT_EVENTS_EXCHANGE;

    let lastError: unknown;
    for (let attempt = 1; attempt <= RabbitMqPublisherService.MAX_ATTEMPTS; attempt++) {
      try {
        await this.channel.publish(exchange, options.routingKey, envelope, {
          contentType: 'application/json',
          persistent: true,
          messageId: envelope.eventId,
          timestamp: Date.now(),
          headers: {
            'x-event-type': envelope.type,
            'x-event-version': envelope.version,
          },
        });
        this.logger.debug(
          `Published eventId=${envelope.eventId} type=${envelope.type} rk=${options.routingKey} attempt=${attempt}`,
        );
        return;
      } catch (err) {
        lastError = err;
        const delayMs =
          RabbitMqPublisherService.BASE_DELAY_MS * Math.pow(2, attempt - 1);
        this.logger.warn(
          `Publish failed (attempt ${attempt}/${RabbitMqPublisherService.MAX_ATTEMPTS}) eventId=${envelope.eventId}: ${(err as Error).message}. Retrying in ${delayMs}ms`,
        );
        await this.sleep(delayMs);
      }
    }

    this.logger.error(
      `Publish permanently failed eventId=${(envelope as EventEnvelope).eventId}`,
      lastError instanceof Error ? lastError.stack : String(lastError),
    );
    throw lastError instanceof Error
      ? lastError
      : new Error('RabbitMQ publish failed');
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
