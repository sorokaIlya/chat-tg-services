import { ChannelType } from '@app/contracts';
import { ConversationEntity } from '../entities/conversation.entity';

export const CONVERSATION_REPOSITORY = Symbol('CONVERSATION_REPOSITORY');

export interface ConversationRepository {
  save(conversation: ConversationEntity): Promise<void>;
  findById(id: string): Promise<ConversationEntity | null>;
  findByExternalChat(params: {
    channel: ChannelType;
    externalChatId: string;
    botId?: string | null;
  }): Promise<ConversationEntity | null>;
}
