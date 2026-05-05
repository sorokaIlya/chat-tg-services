import { EventEnvelope } from '../envelope';
import { ChannelType } from '../enums/channel-type.enum';
import { MessageDirection } from '../enums/message-direction.enum';

export const MESSAGE_SENT_EVENT_TYPE = 'chat.message.sent';

export interface MessageSentPayload {
  messageId: string;
  conversationId: string;
  authorId: string;
  body: string;
  direction: MessageDirection;
  channel: ChannelType;
  externalChatId?: string | null;
  externalMessageId?: string | null;
  botId?: string | null;
}

export type MessageSentEnvelope = EventEnvelope<
  typeof MESSAGE_SENT_EVENT_TYPE,
  MessageSentPayload
>;
