import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { ConsumerModule } from './consumer.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(ConsumerModule);
  app.enableShutdownHooks();

  const config = app.get(ConfigService);
  const port = config.get<number>('CONSUMER_HTTP_PORT', 3001);

  // We expose a tiny HTTP surface only for healthcheck/observability.
  // The real work happens on AMQP.
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`[consumer] listening on :${port}`);
}

void bootstrap();
