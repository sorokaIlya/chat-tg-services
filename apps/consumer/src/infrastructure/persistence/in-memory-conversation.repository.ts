import { Injectable } from '@nestjs/common';
import { ChannelType } from '@app/contracts';
import { ConversationEntity } from '../../domain/entities/conversation.entity';
import { ConversationRepository } from '../../domain/repositories/conversation.repository';

@Injectable()
export class InMemoryConversationRepository implements ConversationRepository {
  private readonly conversations = new Map<string, ConversationEntity>();

  async save(conversation: ConversationEntity): Promise<void> {
    this.conversations.set(conversation.id, conversation);
  }

  async findById(id: string): Promise<ConversationEntity | null> {
    return this.conversations.get(id) ?? null;
  }

  async findByExternalChat(params: {
    channel: ChannelType;
    externalChatId: string;
    botId?: string | null;
  }): Promise<ConversationEntity | null> {
    for (const conversation of this.conversations.values()) {
      const binding = conversation.channelBindings.find(
        (item) =>
          item.channel === params.channel &&
          item.externalChatId === params.externalChatId &&
          (params.botId ? item.botId === params.botId : true),
      );
      if (binding) return conversation;
    }
    return null;
  }
}
