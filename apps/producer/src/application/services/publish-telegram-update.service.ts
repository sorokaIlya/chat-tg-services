import { Inject, Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import {
  EventTopics,
  TELEGRAM_UPDATE_RECEIVED_EVENT_TYPE,
  TelegramUpdateReceivedEnvelope,
} from '@app/contracts';
import {
  EVENT_PUBLISHER,
  EventPublisher,
} from '@app/messaging';

export interface PublishTelegramUpdateInput {
  botId: string;
  externalChatId: string;
  externalUserId: string;
  externalMessageId: string;
  text: string;
}

@Injectable()
export class PublishTelegramUpdateService {
  constructor(
    @Inject(EVENT_PUBLISHER)
    private readonly publisher: EventPublisher,
  ) {}

  async execute(input: PublishTelegramUpdateInput): Promise<{ eventId: string }> {
    const envelope: TelegramUpdateReceivedEnvelope = {
      eventId: uuidv4(),
      occurredAt: new Date().toISOString(),
      type: TELEGRAM_UPDATE_RECEIVED_EVENT_TYPE,
      version: 1,
      attempt: 0,
      payload: input,
    };

    await this.publisher.publish(envelope, {
      topic: EventTopics.ChatTelegramUpdate,
    });

    return { eventId: envelope.eventId };
  }
}
