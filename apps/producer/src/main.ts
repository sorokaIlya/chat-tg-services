import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ProducerModule } from './producer.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(ProducerModule);
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.enableShutdownHooks();

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Chat DDD Producer API')
    .setDescription(
      'HTTP entrypoint for publishing chat messages and Telegram webhook updates into the event-driven pipeline.',
    )
    .setVersion('1.0')
    .addTag('chat')
    .addTag('telegram')
    .addTag('health')
    .build();
  const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, swaggerDocument, {
    jsonDocumentUrl: 'api/docs-json',
  });

  const config = app.get(ConfigService);
  const port = config.get<number>('PRODUCER_HTTP_PORT', 3000);

  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`[producer] listening on :${port}`);
}

void bootstrap();
