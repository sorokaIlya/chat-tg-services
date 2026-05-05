import { DynamicModule, Module, Provider } from '@nestjs/common';
import {
  EVENT_PUBLISHER,
  EVENT_SUBSCRIBER,
} from '@app/messaging';
import { RabbitMqConnectionService } from './rabbitmq-connection.service';
import { RabbitMqPublisherService } from './rabbitmq-publisher.service';
import { RabbitMqConsumerService } from './rabbitmq-consumer.service';
import { RabbitMqEventPublisherAdapter } from './rabbitmq-event-publisher.adapter';
import { RabbitMqEventSubscriberAdapter } from './rabbitmq-event-subscriber.adapter';
import { RABBITMQ_OPTIONS } from './rabbitmq.tokens';
import { RabbitMqOptions } from './types';

export interface RabbitMqAsyncOptions {
  imports?: any[];
  inject?: any[];
  useFactory: (...args: any[]) => Promise<RabbitMqOptions> | RabbitMqOptions;
}

@Module({})
export class RabbitMqModule {
  static forRootAsync(asyncOptions: RabbitMqAsyncOptions): DynamicModule {
    const optionsProvider: Provider = {
      provide: RABBITMQ_OPTIONS,
      useFactory: asyncOptions.useFactory,
      inject: asyncOptions.inject ?? [],
    };

    return {
      module: RabbitMqModule,
      imports: asyncOptions.imports ?? [],
      providers: [
        optionsProvider,
        RabbitMqConnectionService,
        RabbitMqPublisherService,
        RabbitMqConsumerService,
        RabbitMqEventPublisherAdapter,
        RabbitMqEventSubscriberAdapter,
        { provide: EVENT_PUBLISHER, useExisting: RabbitMqEventPublisherAdapter },
        { provide: EVENT_SUBSCRIBER, useExisting: RabbitMqEventSubscriberAdapter },
      ],
      exports: [
        EVENT_PUBLISHER,
        EVENT_SUBSCRIBER,
      ],
      global: true,
    };
  }
}
