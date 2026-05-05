import { randomUUID } from 'crypto';
import { ChannelType, MessageDirection } from '@app/contracts';

export class MessageEntity {
  private constructor(
    public readonly id: string,
    public readonly conversationId: string,
    public readonly authorId: string,
    public readonly body: string,
    public readonly direction: MessageDirection,
    public readonly channel: ChannelType,
    public readonly externalMessageId: string | null,
    public readonly createdAt: Date,
  ) {}

  /**
   * Reconstruct an existing message from the wire (e.g. when a producer
   * already minted the messageId and we are persisting after the fact).
   */
  static rehydrate(params: {
    id: string;
    conversationId: string;
    authorId: string;
    body: string;
    direction: MessageDirection;
    channel: ChannelType;
    externalMessageId?: string | null;
    createdAt?: Date;
  }): MessageEntity {
    if (!params.body.trim()) {
      throw new Error('Message body is empty');
    }

    return new MessageEntity(
      params.id,
      params.conversationId,
      params.authorId,
      params.body.trim(),
      params.direction,
      params.channel,
      params.externalMessageId ?? null,
      params.createdAt ?? new Date(),
    );
  }

  /**
   * Create a brand new message that originated inside this service.
   */
  static create(params: {
    conversationId: string;
    authorId: string;
    body: string;
    direction: MessageDirection;
    channel: ChannelType;
    externalMessageId?: string | null;
  }): MessageEntity {
    return MessageEntity.rehydrate({ ...params, id: randomUUID() });
  }
}
