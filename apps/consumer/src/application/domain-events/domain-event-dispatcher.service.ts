import { Inject, Injectable } from '@nestjs/common';
import { DomainEvent } from '../../domain/events/domain-event.interface';
import { DomainEventHandler } from './domain-event-handler.interface';

export const DOMAIN_EVENT_HANDLERS = Symbol('DOMAIN_EVENT_HANDLERS');

@Injectable()
export class DomainEventDispatcher {
  constructor(
    @Inject(DOMAIN_EVENT_HANDLERS)
    private readonly handlers: DomainEventHandler[],
  ) {}

  async dispatch(events: readonly DomainEvent[]): Promise<void> {
    for (const event of events) {
      for (const handler of this.handlers) {
        if (handler.eventName !== event.eventName) {
          continue;
        }

        await handler.handle(event as never);
      }
    }
  }
}
