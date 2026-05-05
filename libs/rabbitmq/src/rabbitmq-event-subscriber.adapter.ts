import { Injectable } from '@nestjs/common';
import {
  ConsumerGroupDefinition,
  EventSubscriber,
  MessageSubscription,
} from '@app/messaging';
import {
  ConsumerSubscription,
  QueueBindingDefinition,
} from './types';
import { RabbitMqConsumerService } from './rabbitmq-consumer.service';

const CHAT_EVENTS_EXCHANGE = 'chat.events';

@Injectable()
export class RabbitMqEventSubscriberAdapter implements EventSubscriber {
  constructor(private readonly consumer: RabbitMqConsumerService) {}

  subscribe(
    definition: ConsumerGroupDefinition,
    subscriptions: MessageSubscription[],
  ): void {
    const binding: QueueBindingDefinition = {
      queue: this.toQueueName(definition.consumer),
      exchange: CHAT_EVENTS_EXCHANGE,
      routingKeys: [...definition.topics],
      maxAttempts: definition.maxAttempts,
    };

    const mappedSubscriptions: ConsumerSubscription[] = subscriptions.map(
      (subscription) => ({
        type: subscription.type,
        handler: async (envelope) => {
          await subscription.handler(envelope as never);
        },
      }),
    );

    this.consumer.registerQueue(binding, mappedSubscriptions);
  }

  private toQueueName(consumer: string): string {
    return `${consumer}.q`;
  }
}
