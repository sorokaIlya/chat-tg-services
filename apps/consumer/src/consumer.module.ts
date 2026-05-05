import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import * as Joi from 'joi';
import { RabbitMqModule } from '@app/rabbitmq';

import { HealthController } from './http/health.controller';
import { ChatEventsConsumer } from './infrastructure/consumers/chat-events.consumer';
import { PersistMessageService } from './application/services/persist-message.service';
import { PersistTelegramUpdateService } from './application/services/persist-telegram-update.service';
import {
  DOMAIN_EVENT_HANDLERS,
  DomainEventDispatcher,
} from './application/domain-events/domain-event-dispatcher.service';
import { EmitNotificationRequestedOnMessageSentHandler } from './application/domain-events/handlers/emit-notification-requested-on-message-sent.handler';
import { ConversationFactoryService } from './domain/services/conversation-factory.service';
import { CONVERSATION_REPOSITORY } from './domain/repositories/conversation.repository';
import { MESSAGE_REPOSITORY } from './domain/repositories/message.repository';
import { IDEMPOTENCY_STORE } from './application/ports/idempotency-store.port';
import { InMemoryConversationRepository } from './infrastructure/persistence/in-memory-conversation.repository';
import { InMemoryMessageRepository } from './infrastructure/persistence/in-memory-message.repository';
import { InMemoryIdempotencyStore } from './infrastructure/idempotency/in-memory-idempotency-store';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        RABBITMQ_URL: Joi.string().uri().required(),
        CONSUMER_HTTP_PORT: Joi.number().default(3001),
        LOG_LEVEL: Joi.string().default('log'),
      }),
    }),
    RabbitMqModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        url: config.getOrThrow<string>('RABBITMQ_URL'),
        connectionName: 'consumer',
      }),
    }),
  ],
  controllers: [HealthController],
  providers: [
    ConversationFactoryService,
    DomainEventDispatcher,
    PersistMessageService,
    PersistTelegramUpdateService,
    EmitNotificationRequestedOnMessageSentHandler,
    InMemoryConversationRepository,
    InMemoryMessageRepository,
    InMemoryIdempotencyStore,
    { provide: CONVERSATION_REPOSITORY, useExisting: InMemoryConversationRepository },
    { provide: MESSAGE_REPOSITORY, useExisting: InMemoryMessageRepository },
    { provide: IDEMPOTENCY_STORE, useExisting: InMemoryIdempotencyStore },
    {
      provide: DOMAIN_EVENT_HANDLERS,
      inject: [EmitNotificationRequestedOnMessageSentHandler],
      useFactory: (
        emitNotificationRequestedOnMessageSentHandler: EmitNotificationRequestedOnMessageSentHandler,
      ) => [emitNotificationRequestedOnMessageSentHandler],
    },
    ChatEventsConsumer,
  ],
})
export class ConsumerModule {}
