import { EventEnvelope } from '../envelope';

export const TELEGRAM_UPDATE_RECEIVED_EVENT_TYPE = 'chat.telegram.update.received';

export interface TelegramUpdateReceivedPayload {
  botId: string;
  externalChatId: string;
  externalUserId: string;
  externalMessageId: string;
  text: string;
}

export type TelegramUpdateReceivedEnvelope = EventEnvelope<
  typeof TELEGRAM_UPDATE_RECEIVED_EVENT_TYPE,
  TelegramUpdateReceivedPayload
>;
