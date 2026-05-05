import { Injectable } from '@nestjs/common';
import { MessageEntity } from '../../domain/entities/message.entity';
import { MessageRepository } from '../../domain/repositories/message.repository';

@Injectable()
export class InMemoryMessageRepository implements MessageRepository {
  private readonly byConversation = new Map<string, MessageEntity[]>();
  private readonly byId = new Map<string, MessageEntity>();

  async save(message: MessageEntity): Promise<void> {
    this.byId.set(message.id, message);
    const list = this.byConversation.get(message.conversationId) ?? [];
    list.push(message);
    this.byConversation.set(message.conversationId, list);
  }

  async findById(id: string): Promise<MessageEntity | null> {
    return this.byId.get(id) ?? null;
  }

  async findByConversationId(conversationId: string): Promise<MessageEntity[]> {
    return this.byConversation.get(conversationId) ?? [];
  }
}
