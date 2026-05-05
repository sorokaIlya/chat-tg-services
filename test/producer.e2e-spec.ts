import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ChatController } from '../apps/producer/src/http/controllers/chat.controller';
import { TelegramWebhookController } from '../apps/producer/src/http/controllers/telegram-webhook.controller';
import { HealthController } from '../apps/producer/src/http/controllers/health.controller';
import { SendMessageDto } from '../apps/producer/src/http/dto/send-message.dto';
import { TelegramWebhookDto } from '../apps/producer/src/http/dto/telegram-webhook.dto';
import { PublishMessageService } from '../apps/producer/src/application/services/publish-message.service';
import { PublishTelegramUpdateService } from '../apps/producer/src/application/services/publish-telegram-update.service';

describe('Producer API contract (e2e)', () => {
  const publishMessage = {
    execute: jest.fn(),
  };
  const publishTelegramUpdate = {
    execute: jest.fn(),
  };

  let chatController: ChatController;
  let telegramController: TelegramWebhookController;
  let healthController: HealthController;
  let validationPipe: ValidationPipe;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [
        ChatController,
        TelegramWebhookController,
        HealthController,
      ],
      providers: [
        { provide: PublishMessageService, useValue: publishMessage },
        { provide: PublishTelegramUpdateService, useValue: publishTelegramUpdate },
      ],
    }).compile();

    chatController = moduleRef.get(ChatController);
    telegramController = moduleRef.get(TelegramWebhookController);
    healthController = moduleRef.get(HealthController);
    validationPipe = new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('accepts a valid chat message request', async () => {
    publishMessage.execute.mockResolvedValueOnce({
      messageId: 'm-1',
      eventId: 'e-1',
    });

    const dto = await validationPipe.transform(
      {
        authorId: '550e8400-e29b-41d4-a716-446655440000',
        body: 'Hello',
        direction: 'outbound',
        channel: 'telegram',
        externalChatId: '123456789',
      },
      {
        type: 'body',
        metatype: SendMessageDto,
      },
    );

    const response = await chatController.sendMessage('c-1', dto);

    expect(response).toEqual({
      accepted: true,
      messageId: 'm-1',
      eventId: 'e-1',
    });
    expect(publishMessage.execute).toHaveBeenCalledWith({
      conversationId: 'c-1',
      authorId: '550e8400-e29b-41d4-a716-446655440000',
      body: 'Hello',
      direction: 'outbound',
      channel: 'telegram',
      externalChatId: '123456789',
      externalMessageId: null,
      botId: null,
    });
  });

  it('rejects invalid chat payloads with validation errors', async () => {
    await expect(
      validationPipe.transform(
        {
          authorId: 'not-a-uuid',
          body: '',
          direction: 'sideways',
          channel: 'fax',
        },
        {
          type: 'body',
          metatype: SendMessageDto,
        },
      ),
    ).rejects.toThrow();

    expect(publishMessage.execute).not.toHaveBeenCalled();
  });

  it('publishes telegram webhook updates with text', async () => {
    publishTelegramUpdate.execute.mockResolvedValueOnce({
      eventId: 'tg-e-1',
    });

    const dto = await validationPipe.transform(
      {
        message: {
          message_id: 7,
          text: 'ping',
          chat: { id: 123 },
          from: { id: 456 },
        },
      },
      {
        type: 'body',
        metatype: TelegramWebhookDto,
      },
    );

    const response = await telegramController.handleWebhook('bot-main', dto);

    expect(response).toEqual({
      ok: true,
      eventId: 'tg-e-1',
    });
    expect(publishTelegramUpdate.execute).toHaveBeenCalledWith({
      botId: 'bot-main',
      externalChatId: '123',
      externalUserId: '456',
      externalMessageId: '7',
      text: 'ping',
    });
  });

  it('skips telegram webhook updates without text', async () => {
    const dto = await validationPipe.transform(
      {
        message: {
          message_id: 7,
          chat: { id: 123 },
          from: { id: 456 },
        },
      },
      {
        type: 'body',
        metatype: TelegramWebhookDto,
      },
    );

    const response = await telegramController.handleWebhook('bot-main', dto);

    expect(response).toEqual({
      ok: true,
      skipped: true,
    });
    expect(publishTelegramUpdate.execute).not.toHaveBeenCalled();
  });

  it('exposes producer healthcheck payload', () => {
    const response = healthController.ping();

    expect(response.ok).toBe(true);
    expect(response.service).toBe('producer');
    expect(typeof response.ts).toBe('string');
  });
});
