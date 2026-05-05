import { AnyEventEnvelope, EventEnvelope } from '@app/contracts';

export interface PublishParams {
  topic: string;
}

export interface ConsumerGroupDefinition {
  consumer: string;
  topics: string[];
  maxAttempts?: number;
}

export type MessageHandler<
  TEnvelope extends AnyEventEnvelope = AnyEventEnvelope,
> = (envelope: TEnvelope) => Promise<void>;

export interface MessageSubscription<
  TType extends string = string,
  TPayload = unknown,
> {
  type: TType;
  handler: MessageHandler<EventEnvelope<TType, TPayload>>;
}

export interface EventPublisher {
  publish<TEnvelope extends AnyEventEnvelope>(
    envelope: TEnvelope,
    params: PublishParams,
  ): Promise<void>;
}

export interface EventSubscriber {
  subscribe(
    definition: ConsumerGroupDefinition,
    subscriptions: MessageSubscription[],
  ): void;
}
