import {
  ChannelType,
  EventTopics,
  MessageDirection,
  MESSAGE_SENT_EVENT_TYPE,
  MessageSentEnvelope,
} from '@app/contracts';
import { EventPublisher } from '@app/messaging';
import { PublishMessageService } from './publish-message.service';

describe('PublishMessageService', () => {
  const buildService = () => {
    const publisher = {
      publish: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<EventPublisher>;
    const service = new PublishMessageService(publisher);
    return { service, publisher };
  };

  it('publishes a MessageSent envelope with a fresh UUID and routing key', async () => {
    const { service, publisher } = buildService();

    const result = await service.execute({
      conversationId: 'c-1',
      authorId: 'u-1',
      body: 'hello',
      direction: MessageDirection.OUTBOUND,
      channel: ChannelType.WEB,
      externalChatId: null,
      externalMessageId: null,
      botId: null,
    });

    expect(result.messageId).toMatch(/^[0-9a-f-]{36}$/);
    expect(result.eventId).toMatch(/^[0-9a-f-]{36}$/);
    expect(result.messageId).not.toEqual(result.eventId);

    expect(publisher.publish).toHaveBeenCalledTimes(1);
    const [rawEnvelope, opts] = publisher.publish.mock.calls[0];
    const envelope = rawEnvelope as MessageSentEnvelope;
    expect(envelope.type).toBe(MESSAGE_SENT_EVENT_TYPE);
    expect(envelope.attempt).toBe(0);
    expect(envelope.version).toBe(1);
    expect(envelope.payload.body).toBe('hello');
    expect(opts.topic).toBe(EventTopics.ChatMessageOutbound);
  });

  it('propagates publisher errors so the caller can return 5xx', async () => {
    const { service, publisher } = buildService();
    publisher.publish.mockRejectedValueOnce(new Error('broker down'));

    await expect(
      service.execute({
        conversationId: 'c-1',
        authorId: 'u-1',
        body: 'hi',
        direction: MessageDirection.OUTBOUND,
        channel: ChannelType.WEB,
        externalChatId: null,
        externalMessageId: null,
        botId: null,
      }),
    ).rejects.toThrow('broker down');
  });
});
