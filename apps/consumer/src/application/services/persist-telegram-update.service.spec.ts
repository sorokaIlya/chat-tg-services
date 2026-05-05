import { ChannelType, TelegramUpdateReceivedPayload } from '@app/contracts';
import { DomainEventDispatcher } from '../domain-events/domain-event-dispatcher.service';
import { PersistTelegramUpdateService } from './persist-telegram-update.service';
import { ConversationFactoryService } from '../../domain/services/conversation-factory.service';
import { InMemoryConversationRepository } from '../../infrastructure/persistence/in-memory-conversation.repository';
import { InMemoryMessageRepository } from '../../infrastructure/persistence/in-memory-message.repository';
import { InMemoryIdempotencyStore } from '../../infrastructure/idempotency/in-memory-idempotency-store';

const basePayload = (
  overrides: Partial<TelegramUpdateReceivedPayload> = {},
): TelegramUpdateReceivedPayload => ({
  externalChatId: '12345',
  externalMessageId: '55',
  externalUserId: 'user-1',
  botId: 'bot-1',
  text: 'hello from telegram',
  ...overrides,
});

const buildSut = () => {
  const conversations = new InMemoryConversationRepository();
  const messages = new InMemoryMessageRepository();
  const idempotency = new InMemoryIdempotencyStore();
  const factory = new ConversationFactoryService();
  const dispatcher = new DomainEventDispatcher([]);

  const service = new PersistTelegramUpdateService(
    conversations,
    messages,
    idempotency,
    factory,
    dispatcher,
  );

  return { service, conversations, messages };
};

describe('PersistTelegramUpdateService', () => {
  it('persists an inbound telegram message and drains pulled domain events', async () => {
    const { service, conversations, messages } = buildSut();

    await service.execute('tg-1', basePayload());

    const conversation = await conversations.findByExternalChat({
      channel: ChannelType.TELEGRAM,
      externalChatId: '12345',
      botId: 'bot-1',
    });

    expect(conversation).not.toBeNull();
    expect(conversation?.pullDomainEvents()).toEqual([]);

    const stored = await messages.findByConversationId(conversation!.id);
    expect(stored).toHaveLength(1);
    expect(stored[0].body).toBe('hello from telegram');
  });
});
