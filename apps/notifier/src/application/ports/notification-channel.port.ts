export interface NotificationMessage {
  recipient: string;
  text: string;
  sourceMessageId?: string | null;
}

export interface NotificationSendResult {
  providerMessageId?: string | number | null;
}

export interface NotificationChannel {
  readonly channel: string;
  send(message: NotificationMessage): Promise<NotificationSendResult>;
}

export const NOTIFICATION_CHANNELS = Symbol('NOTIFICATION_CHANNELS');
