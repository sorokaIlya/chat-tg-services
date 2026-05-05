import { EventEnvelope } from '../envelope';

export const NOTIFICATION_REQUESTED_EVENT_TYPE = 'notification.requested';

export interface NotificationRequestedPayload {
  /** Logical outbound channel, e.g. telegram, whatsapp. */
  channel: string;
  /** Channel-specific recipient, e.g. chat id, phone number, handle. */
  recipient: string;
  /** Free-form text payload. */
  text: string;
  /** Optional correlation back to the originating domain message. */
  sourceMessageId?: string | null;
}

export type NotificationRequestedEnvelope = EventEnvelope<
  typeof NOTIFICATION_REQUESTED_EVENT_TYPE,
  NotificationRequestedPayload
>;
