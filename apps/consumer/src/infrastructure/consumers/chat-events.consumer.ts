import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import {
  ConsumerGroups,
  ConsumerTopicBindings,
  MESSAGE_SENT_EVENT_TYPE,
  MessageSentEnvelope,
  TELEGRAM_UPDATE_RECEIVED_EVENT_TYPE,
  TelegramUpdateReceivedEnvelope,
} from '@app/contracts';
import {
  EVENT_SUBSCRIBER,
  EventSubscriber,
} from '@app/messaging';
import { PersistMessageService } from '../../application/services/persist-message.service';
import { PersistTelegramUpdateService } from '../../application/services/persist-telegram-update.service';
import { Inject } from '@nestjs/common';

@Injectable()
export class ChatEventsConsumer implements OnApplicationBootstrap {
  constructor(
    @Inject(EVENT_SUBSCRIBER)
    private readonly consumer: EventSubscriber,
    private readonly persistMessage: PersistMessageService,
    private readonly persistTelegramUpdate: PersistTelegramUpdateService,
  ) {}

  onApplicationBootstrap(): void {
    this.consumer.subscribe(
      {
        consumer: ConsumerGroups.ChatPersister,
        topics: [...ConsumerTopicBindings[ConsumerGroups.ChatPersister]],
        maxAttempts: 3,
      },
      [
        {
          type: MESSAGE_SENT_EVENT_TYPE,
          handler: async (env) => {
            const envelope = env as MessageSentEnvelope;
            await this.persistMessage.execute(envelope.eventId, envelope.payload);
          },
        },
        {
          type: TELEGRAM_UPDATE_RECEIVED_EVENT_TYPE,
          handler: async (env) => {
            const envelope = env as TelegramUpdateReceivedEnvelope;
            await this.persistTelegramUpdate.execute(
              envelope.eventId,
              envelope.payload,
            );
          },
        },
      ],
    );
  }
}
