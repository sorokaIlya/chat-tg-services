import { randomUUID } from 'crypto';
import { ChannelBindingEntity } from './channel-binding.entity';
import { MessageEntity } from './message.entity';
import { DomainEvent } from '../events/domain-event.interface';
import { MessageSentDomainEvent } from '../events/message-sent.event';

export class ConversationEntity {
  private domainEvents: DomainEvent[] = [];

  private constructor(
    public readonly id: string,
    public readonly subject: string | null,
    public readonly participants: string[],
    public readonly channelBindings: ChannelBindingEntity[],
    public readonly messages: MessageEntity[],
    public readonly createdAt: Date,
    public updatedAt: Date,
  ) {}

  static create(params: {
    id?: string;
    subject?: string | null;
    participants: string[];
    channelBindings?: ChannelBindingEntity[];
  }): ConversationEntity {
    if (params.participants.length === 0) {
      throw new Error('Conversation must have at least one participant');
    }
    const now = new Date();
    return new ConversationEntity(
      params.id ?? randomUUID(),
      params.subject ?? null,
      params.participants,
      params.channelBindings ?? [],
      [],
      now,
      now,
    );
  }

  addMessage(message: MessageEntity): void {
    if (message.conversationId !== this.id) {
      throw new Error('Message does not belong to this conversation');
    }
    this.messages.push(message);
    this.updatedAt = new Date();
    this.recordDomainEvent(new MessageSentDomainEvent(this.id, message.id));
  }

  pullDomainEvents(): DomainEvent[] {
    const events = [...this.domainEvents];
    this.domainEvents = [];
    return events;
  }

  private recordDomainEvent(event: DomainEvent): void {
    this.domainEvents.push(event);
  }
}
