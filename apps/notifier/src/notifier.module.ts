import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import * as Joi from 'joi';
import { RabbitMqModule } from '@app/rabbitmq';
import { HealthController } from './http/health.controller';
import { NotificationConsumer } from './consumers/notification.consumer';
import { InMemoryIdempotencyStore } from './infrastructure/idempotency/in-memory-idempotency-store';
import { IDEMPOTENCY_STORE } from './application/ports/idempotency-store.port';
import {
  NOTIFICATION_CHANNELS,
} from './application/ports/notification-channel.port';
import { SendNotificationService } from './application/services/send-notification.service';
import { TelegramBotApiClient } from './infrastructure/channels/telegram/telegram-bot-api.client';
import { TelegramNotificationChannel } from './infrastructure/channels/telegram/telegram-notification.channel';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        RABBITMQ_URL: Joi.string().uri().required(),
        TELEGRAM_BOT_TOKEN: Joi.string().required(),
        TELEGRAM_API_BASE: Joi.string()
          .uri()
          .default('https://api.telegram.org'),
        NOTIFIER_HTTP_PORT: Joi.number().default(3002),
        LOG_LEVEL: Joi.string().default('log'),
      }),
    }),
    RabbitMqModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        url: config.getOrThrow<string>('RABBITMQ_URL'),
        connectionName: 'notifier',
      }),
    }),
  ],
  controllers: [HealthController],
  providers: [
    TelegramBotApiClient,
    TelegramNotificationChannel,
    SendNotificationService,
    InMemoryIdempotencyStore,
    { provide: IDEMPOTENCY_STORE, useExisting: InMemoryIdempotencyStore },
    {
      provide: NOTIFICATION_CHANNELS,
      inject: [TelegramNotificationChannel],
      useFactory: (telegramNotificationChannel: TelegramNotificationChannel) => [
        telegramNotificationChannel,
      ],
    },
    NotificationConsumer,
  ],
})
export class NotifierModule {}
