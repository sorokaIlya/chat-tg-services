import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  ChannelType,
  MessageDirection,
  TelegramUpdateReceivedPayload,
} from '@app/contracts';
import {
  CONVERSATION_REPOSITORY,
  ConversationRepository,
} from '../../domain/repositories/conversation.repository';
import {
  MESSAGE_REPOSITORY,
  MessageRepository,
} from '../../domain/repositories/message.repository';
import { ConversationFactoryService } from '../../domain/services/conversation-factory.service';
import { MessageEntity } from '../../domain/entities/message.entity';
import {
  IDEMPOTENCY_STORE,
  IdempotencyStore,
} from '../ports/idempotency-store.port';
import { DomainEventDispatcher } from '../domain-events/domain-event-dispatcher.service';

@Injectable()
export class PersistTelegramUpdateService {
  private readonly logger = new Logger(PersistTelegramUpdateService.name);

  constructor(
    @Inject(CONVERSATION_REPOSITORY)
    private readonly conversationRepository: ConversationRepository,
    @Inject(MESSAGE_REPOSITORY)
    private readonly messageRepository: MessageRepository,
    @Inject(IDEMPOTENCY_STORE)
    private readonly idempotency: IdempotencyStore,
    private readonly conversationFactory: ConversationFactoryService,
    private readonly domainEventDispatcher: DomainEventDispatcher,
  ) {}

  async execute(eventId: string, payload: TelegramUpdateReceivedPayload): Promise<void> {
    const fresh = await this.idempotency.markIfNew(`tg-upd:${eventId}`);
    if (!fresh) {
      this.logger.log(`Duplicate eventId=${eventId} ignored`);
      return;
    }

    let conversation = await this.conversationRepository.findByExternalChat({
      channel: ChannelType.TELEGRAM,
      externalChatId: payload.externalChatId,
      botId: payload.botId,
    });

    if (!conversation) {
      conversation = this.conversationFactory.createTelegramConversation({
        externalChatId: payload.externalChatId,
        participantIds: [payload.externalUserId, payload.botId],
        botId: payload.botId,
      });
      await this.conversationRepository.save(conversation);
    }

    const message = MessageEntity.create({
      conversationId: conversation.id,
      authorId: payload.externalUserId,
      body: payload.text,
      direction: MessageDirection.INBOUND,
      channel: ChannelType.TELEGRAM,
      externalMessageId: payload.externalMessageId,
    });

    conversation.addMessage(message);
    await this.messageRepository.save(message);
    await this.conversationRepository.save(conversation);
    await this.domainEventDispatcher.dispatch(conversation.pullDomainEvents());

    this.logger.log(
      `Persisted inbound telegram message conversationId=${conversation.id} externalMessageId=${payload.externalMessageId}`,
    );
  }
}
