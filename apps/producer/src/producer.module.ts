import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import * as Joi from 'joi';
import { RabbitMqModule } from '@app/rabbitmq';
import { ChatController } from './http/controllers/chat.controller';
import { TelegramWebhookController } from './http/controllers/telegram-webhook.controller';
import { HealthController } from './http/controllers/health.controller';
import { ChatGateway } from './ws/chat.gateway';
import { PublishMessageService } from './application/services/publish-message.service';
import { PublishTelegramUpdateService } from './application/services/publish-telegram-update.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        RABBITMQ_URL: Joi.string().uri().required(),
        PRODUCER_HTTP_PORT: Joi.number().default(3000),
        LOG_LEVEL: Joi.string().default('log'),
      }),
    }),
    RabbitMqModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        url: config.getOrThrow<string>('RABBITMQ_URL'),
        connectionName: 'producer',
      }),
    }),
  ],
  controllers: [ChatController, TelegramWebhookController, HealthController],
  providers: [PublishMessageService, PublishTelegramUpdateService, ChatGateway],
})
export class ProducerModule {}
