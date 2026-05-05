import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { NotifierModule } from './notifier.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(NotifierModule);
  app.enableShutdownHooks();

  const config = app.get(ConfigService);
  const port = config.get<number>('NOTIFIER_HTTP_PORT', 3002);

  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`[notifier] listening on :${port}`);
}

void bootstrap();
