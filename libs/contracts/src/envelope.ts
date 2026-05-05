/**
 * Universal envelope wrapping every event we publish to RabbitMQ.
 *
 * Why an envelope:
 *  - `eventId` lets the consumer deduplicate (idempotency).
 *  - `occurredAt` lets the consumer reason about late delivery.
 *  - `type` + `version` lets us evolve schemas without ambiguity.
 *  - `payload` is the actual domain event body.
 *  - `attempt` is incremented by the consumer-side retry machinery; producer always emits 0.
 */
export interface EventEnvelope<TType extends string = string, TPayload = unknown> {
  readonly eventId: string;
  readonly occurredAt: string;
  readonly type: TType;
  readonly version: number;
  readonly attempt: number;
  readonly payload: TPayload;
}

export type AnyEventEnvelope = EventEnvelope<string, unknown>;
