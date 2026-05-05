import { ChannelType } from '@app/contracts';
import { SendNotificationService } from './send-notification.service';
import { InMemoryIdempotencyStore } from '../../infrastructure/idempotency/in-memory-idempotency-store';
import { NotificationChannel } from '../ports/notification-channel.port';

const buildSut = () => {
  const telegramChannel: NotificationChannel = {
    channel: ChannelType.TELEGRAM,
    send: jest.fn().mockResolvedValue({ providerMessageId: 42 }),
  };
  const idempotency = new InMemoryIdempotencyStore();
  const service = new SendNotificationService([telegramChannel], idempotency);

  return {
    service,
    telegramChannel: telegramChannel as NotificationChannel & {
      send: jest.Mock;
    },
  };
};

describe('SendNotificationService', () => {
  it('dispatches through the matching notification channel', async () => {
    const { service, telegramChannel } = buildSut();

    await service.execute('e-1', {
      channel: ChannelType.TELEGRAM,
      recipient: '123',
      text: 'hi',
      sourceMessageId: 'm-1',
    });

    expect(telegramChannel.send).toHaveBeenCalledWith({
      recipient: '123',
      text: 'hi',
      sourceMessageId: 'm-1',
    });
  });

  it('skips duplicate eventId without calling the channel twice', async () => {
    const { service, telegramChannel } = buildSut();

    await service.execute('e-dup', {
      channel: ChannelType.TELEGRAM,
      recipient: '1',
      text: 'a',
    });
    await service.execute('e-dup', {
      channel: ChannelType.TELEGRAM,
      recipient: '1',
      text: 'a',
    });

    expect(telegramChannel.send).toHaveBeenCalledTimes(1);
  });

  it('fails when no channel implementation is registered', async () => {
    const idempotency = new InMemoryIdempotencyStore();
    const service = new SendNotificationService([], idempotency);

    await expect(
      service.execute('e-2', {
        channel: 'whatsapp',
        recipient: '1',
        text: 'a',
      }),
    ).rejects.toThrow('No notification channel registered for whatsapp');
  });
});
