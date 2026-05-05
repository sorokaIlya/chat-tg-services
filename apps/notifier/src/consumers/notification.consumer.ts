import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import {
  ConsumerGroups,
  ConsumerTopicBindings,
  NOTIFICATION_REQUESTED_EVENT_TYPE,
  NotificationRequestedEnvelope,
} from '@app/contracts';
import {
  EVENT_SUBSCRIBER,
  EventSubscriber,
} from '@app/messaging';
import { SendNotificationService } from '../application/services/send-notification.service';
import { Inject } from '@nestjs/common';

@Injectable()
export class NotificationConsumer implements OnApplicationBootstrap {
  constructor(
    @Inject(EVENT_SUBSCRIBER)
    private readonly consumer: EventSubscriber,
    private readonly sendNotification: SendNotificationService,
  ) {}

  onApplicationBootstrap(): void {
    this.consumer.subscribe(
      {
        consumer: ConsumerGroups.Notifier,
        topics: [...ConsumerTopicBindings[ConsumerGroups.Notifier]],
        maxAttempts: 5,
      },
      [
        {
          type: NOTIFICATION_REQUESTED_EVENT_TYPE,
          handler: async (env) => {
            const envelope = env as NotificationRequestedEnvelope;
            await this.sendNotification.execute(envelope.eventId, envelope.payload);
          },
        },
      ],
    );
  }
}
