import {
  ChannelType,
  EventTopics,
  MessageDirection,
  MessageSentPayload,
  NotificationRequestedEnvelope,
} from '@app/contracts';
import { EventPublisher } from '@app/messaging';
import { DomainEventDispatcher } from '../domain-events/domain-event-dispatcher.service';
import { EmitNotificationRequestedOnMessageSentHandler } from '../domain-events/handlers/emit-notification-requested-on-message-sent.handler';
import { PersistMessageService } from './persist-message.service';
import { ConversationFactoryService } from '../../domain/services/conversation-factory.service';
import { InMemoryConversationRepository } from '../../infrastructure/persistence/in-memory-conversation.repository';
import { InMemoryMessageRepository } from '../../infrastructure/persistence/in-memory-message.repository';
import { InMemoryIdempotencyStore } from '../../infrastructure/idempotency/in-memory-idempotency-store';

const basePayload = (overrides: Partial<MessageSentPayload> = {}): MessageSentPayload => ({
  messageId: '11111111-1111-1111-1111-111111111111',
  conversationId: '22222222-2222-2222-2222-222222222222',
  authorId: '33333333-3333-3333-3333-333333333333',
  body: 'hello',
  direction: MessageDirection.OUTBOUND,
  channel: ChannelType.WEB,
  externalChatId: null,
  externalMessageId: null,
  botId: null,
  ...overrides,
});

const buildSut = () => {
  const conversations = new InMemoryConversationRepository();
  const messages = new InMemoryMessageRepository();
  const idempotency = new InMemoryIdempotencyStore();
  const factory = new ConversationFactoryService();
  const publisher = {
    publish: jest.fn().mockResolvedValue(undefined),
  } as unknown as jest.Mocked<EventPublisher>;
  const emitNotificationRequested = new EmitNotificationRequestedOnMessageSentHandler(
    conversations,
    messages,
    publisher,
  );
  const dispatcher = new DomainEventDispatcher([emitNotificationRequested]);

  const service = new PersistMessageService(
    conversations,
    messages,
    idempotency,
    factory,
    dispatcher,
  );

  return { service, conversations, messages, idempotency, publisher };
};

describe('PersistMessageService', () => {
  it('persists a new web message and creates the conversation if missing', async () => {
    const { service, conversations, messages } = buildSut();

    await service.execute('e-1', basePayload());

    const conv = await conversations.findById('22222222-2222-2222-2222-222222222222');
    expect(conv).not.toBeNull();
    const stored = await messages.findByConversationId('22222222-2222-2222-2222-222222222222');
    expect(stored).toHaveLength(1);
    expect(stored[0].body).toBe('hello');
    expect(conv?.pullDomainEvents()).toEqual([]);
  });

  it('is idempotent: duplicate eventId is a no-op', async () => {
    const { service, messages } = buildSut();

    await service.execute('e-dup', basePayload());
    await service.execute('e-dup', basePayload());

    const stored = await messages.findByConversationId('22222222-2222-2222-2222-222222222222');
    expect(stored).toHaveLength(1);
  });

  it('emits a generic notification when the outbound message targets an external channel', async () => {
    const { service, publisher } = buildSut();

    await service.execute(
      'e-2',
      basePayload({
        channel: ChannelType.TELEGRAM,
        externalChatId: '999',
        body: 'ping tg',
      }),
    );

    expect(publisher.publish).toHaveBeenCalledTimes(1);
    const [rawEnvelope, opts] = publisher.publish.mock.calls[0];
    const envelope = rawEnvelope as NotificationRequestedEnvelope;
    expect(opts.topic).toBe(EventTopics.NotificationRequested);
    expect(envelope.payload.channel).toBe(ChannelType.TELEGRAM);
    expect(envelope.payload.recipient).toBe('999');
    expect(envelope.payload.text).toBe('ping tg');
  });

  it('does not emit a notification for inbound messages', async () => {
    const { service, publisher } = buildSut();

    await service.execute(
      'e-3',
      basePayload({
        direction: MessageDirection.INBOUND,
        channel: ChannelType.TELEGRAM,
        externalChatId: '999',
      }),
    );

    expect(publisher.publish).not.toHaveBeenCalled();
  });
});
