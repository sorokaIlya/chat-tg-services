import { Inject, Injectable, Logger } from '@nestjs/common';
import { NotificationRequestedPayload } from '@app/contracts';
import {
  IDEMPOTENCY_STORE,
  IdempotencyStore,
} from '../ports/idempotency-store.port';
import {
  NOTIFICATION_CHANNELS,
  NotificationChannel,
} from '../ports/notification-channel.port';

@Injectable()
export class SendNotificationService {
  private readonly logger = new Logger(SendNotificationService.name);

  constructor(
    @Inject(NOTIFICATION_CHANNELS)
    private readonly channels: NotificationChannel[],
    @Inject(IDEMPOTENCY_STORE)
    private readonly idempotency: IdempotencyStore,
  ) {}

  async execute(
    eventId: string,
    payload: NotificationRequestedPayload,
  ): Promise<void> {
    const fresh = await this.idempotency.markIfNew(`notify:${eventId}`);
    if (!fresh) {
      this.logger.log(`Duplicate eventId=${eventId} ignored`);
      return;
    }

    const channel = this.channels.find((item) => item.channel === payload.channel);
    if (!channel) {
      throw new Error(`No notification channel registered for ${payload.channel}`);
    }

    const result = await channel.send({
      recipient: payload.recipient,
      text: payload.text,
      sourceMessageId: payload.sourceMessageId ?? null,
    });

    this.logger.log(
      `Notification OK channel=${payload.channel} recipient=${payload.recipient} providerMessageId=${result.providerMessageId ?? 'n/a'} sourceMessageId=${payload.sourceMessageId ?? 'n/a'}`,
    );
  }
}
