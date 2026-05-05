import { DomainEvent } from './domain-event.interface';

export class MessageSentDomainEvent implements DomainEvent {
  readonly occurredAt = new Date();
  readonly eventName = 'chat.message_sent';

  constructor(
    public readonly conversationId: string,
    public readonly messageId: string,
  ) {}
}
