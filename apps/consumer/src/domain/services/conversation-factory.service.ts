import { Injectable } from '@nestjs/common';
import { ChannelType } from '@app/contracts';
import { ChannelBindingEntity } from '../entities/channel-binding.entity';
import { ConversationEntity } from '../entities/conversation.entity';

@Injectable()
export class ConversationFactoryService {
  createTelegramConversation(params: {
    conversationId?: string;
    externalChatId: string;
    participantIds: string[];
    botId?: string | null;
    subject?: string;
  }): ConversationEntity {
    return ConversationEntity.create({
      id: params.conversationId,
      subject: params.subject ?? 'Telegram chat',
      participants: params.participantIds,
      channelBindings: [
        new ChannelBindingEntity(
          ChannelType.TELEGRAM,
          params.externalChatId,
          params.botId ?? null,
        ),
      ],
    });
  }

  createWebConversation(params: {
    conversationId: string;
    participantIds: string[];
  }): ConversationEntity {
    return ConversationEntity.create({
      id: params.conversationId,
      subject: 'Web chat',
      participants: params.participantIds,
      channelBindings: [],
    });
  }
}
