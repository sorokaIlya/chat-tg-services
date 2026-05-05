import { MessageEntity } from '../entities/message.entity';

export const MESSAGE_REPOSITORY = Symbol('MESSAGE_REPOSITORY');

export interface MessageRepository {
  save(message: MessageEntity): Promise<void>;
  findById(id: string): Promise<MessageEntity | null>;
  findByConversationId(conversationId: string): Promise<MessageEntity[]>;
}
