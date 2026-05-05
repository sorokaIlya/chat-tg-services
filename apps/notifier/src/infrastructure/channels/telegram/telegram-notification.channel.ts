import { Injectable } from '@nestjs/common';
import { ChannelType } from '@app/contracts';
import {
  NotificationChannel,
  NotificationMessage,
  NotificationSendResult,
} from '../../../application/ports/notification-channel.port';
import { TelegramBotApiClient } from './telegram-bot-api.client';

@Injectable()
export class TelegramNotificationChannel implements NotificationChannel {
  readonly channel = ChannelType.TELEGRAM;

  constructor(private readonly telegram: TelegramBotApiClient) {}

  async send(message: NotificationMessage): Promise<NotificationSendResult> {
    const { messageId } = await this.telegram.sendMessage(
      message.recipient,
      message.text,
    );

    return { providerMessageId: messageId };
  }
}
