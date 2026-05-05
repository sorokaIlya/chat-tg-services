import {
  Inject,
  Injectable,
  Logger,
  OnApplicationShutdown,
  OnModuleInit,
} from '@nestjs/common';
import {
  AmqpConnectionManager,
  ChannelWrapper,
  connect,
} from 'amqp-connection-manager';
import { RABBITMQ_OPTIONS } from './rabbitmq.tokens';
import { RabbitMqOptions } from './types';

const CHAT_EVENTS_EXCHANGE = 'chat.events';
const CHAT_EVENTS_DLX = 'chat.events.dlx';
const DLQ_NAME = 'chat.events.dlq';

/**
 * Owns the AMQP connection. Survives broker restarts via amqp-connection-manager
 * (auto-reconnect + buffered publishes while disconnected).
 *
 * On boot we assert a stable topology: the topic exchange, the dead-letter
 * exchange, and the DLQ. App-specific queues are asserted by the consumer.
 */
@Injectable()
export class RabbitMqConnectionService
  implements OnModuleInit, OnApplicationShutdown
{
  private readonly logger = new Logger(RabbitMqConnectionService.name);
  private connection!: AmqpConnectionManager;
  private setupChannel!: ChannelWrapper;

  constructor(
    @Inject(RABBITMQ_OPTIONS)
    private readonly options: RabbitMqOptions,
  ) {}

  async onModuleInit(): Promise<void> {
    this.connection = connect([this.options.url], {
      connectionOptions: {
        clientProperties: {
          connection_name: this.options.connectionName ?? 'chat-service',
        },
      },
      heartbeatIntervalInSeconds: 15,
      reconnectTimeInSeconds: 5,
    });

    this.connection.on('connect', () =>
      this.logger.log(`RabbitMQ connected (${this.options.connectionName ?? 'chat'})`),
    );
    this.connection.on('disconnect', ({ err }) =>
      this.logger.warn(`RabbitMQ disconnected: ${err?.message ?? 'unknown'}`),
    );
    this.connection.on('connectFailed', ({ err }) =>
      this.logger.error(`RabbitMQ connect failed: ${err?.message ?? 'unknown'}`),
    );

    this.setupChannel = this.connection.createChannel({
      json: true,
      setup: async (ch: import('amqplib').ConfirmChannel) => {
        await ch.assertExchange(CHAT_EVENTS_EXCHANGE, 'topic', { durable: true });
        await ch.assertExchange(CHAT_EVENTS_DLX, 'fanout', { durable: true });
        await ch.assertQueue(DLQ_NAME, { durable: true });
        await ch.bindQueue(DLQ_NAME, CHAT_EVENTS_DLX, '');
      },
    });

    await this.setupChannel.waitForConnect();
    this.logger.log('RabbitMQ base topology asserted');
  }

  async onApplicationShutdown(): Promise<void> {
    try {
      await this.setupChannel?.close();
      await this.connection?.close();
    } catch (e) {
      this.logger.warn(`Error closing RabbitMQ connection: ${(e as Error).message}`);
    }
  }

  getConnection(): AmqpConnectionManager {
    return this.connection;
  }
}
