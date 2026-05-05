import { ConsumeMessage } from 'amqplib';
import { AnyEventEnvelope, EventEnvelope } from '@app/contracts';

export interface RabbitMqOptions {
  /** AMQP connection URL, e.g. amqp://guest:guest@rabbitmq:5672 */
  url: string;
  /** Optional client name shown in RabbitMQ management UI. */
  connectionName?: string;
}

export interface PublishOptions {
  /** Routing key on the exchange. */
  routingKey: string;
  /** Override target exchange. Defaults to the chat events exchange. */
  exchange?: string;
}

export interface QueueBindingDefinition {
  queue: string;
  exchange: string;
  routingKeys: string[];
  /** Dead-letter exchange to attach to this queue. */
  deadLetterExchange?: string;
  /** Per-message TTL in ms. Useful for retry queues. */
  messageTtlMs?: number;
  /** Override after how many attempts the message is sent to DLQ. */
  maxAttempts?: number;
}

export type ConsumerHandler<TEnvelope extends AnyEventEnvelope = AnyEventEnvelope> = (
  envelope: TEnvelope,
  raw: ConsumeMessage,
) => Promise<void>;

export interface ConsumerSubscription<TType extends string = string, TPayload = unknown> {
  /** Match envelope.type — used to dispatch the right handler within a queue. */
  type: TType;
  handler: ConsumerHandler<EventEnvelope<TType, TPayload>>;
}
