import { ChannelType } from '@app/contracts';

export class ChannelBindingEntity {
  constructor(
    public readonly channel: ChannelType,
    public readonly externalChatId: string,
    public readonly botId: string | null,
  ) {}
}
