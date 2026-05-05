import { DomainEvent } from '../../domain/events/domain-event.interface';

export interface DomainEventHandler<TEvent extends DomainEvent = DomainEvent> {
  readonly eventName: TEvent['eventName'];
  handle(event: TEvent): Promise<void>;
}
