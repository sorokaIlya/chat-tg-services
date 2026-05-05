import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  ChannelType,
  MessageSentPayload,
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

/**
 * Take a MessageSent envelope, persist it (creating a conversation if needed),
 * then dispatch domain events collected by the aggregate.
 */
@Injectable()
export class PersistMessageService {
  private readonly logger = new Logger(PersistMessageService.name);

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

  async execute(eventId: string, payload: MessageSentPayload): Promise<void> {
    const fresh = await this.idempotency.markIfNew(`msg:${eventId}`);
    if (!fresh) {
      this.logger.log(`Duplicate eventId=${eventId} ignored`);
      return;
    }

    let conversation =
      (await this.conversationRepository.findById(payload.conversationId)) ??
      null;

    if (!conversation) {
      conversation = this.createConversation(payload);
    }

    const message = MessageEntity.rehydrate({
      id: payload.messageId,
      conversationId: payload.conversationId,
      authorId: payload.authorId,
      body: payload.body,
      direction: payload.direction,
      channel: payload.channel,
      externalMessageId: payload.externalMessageId ?? null,
    });

    conversation.addMessage(message);
    await this.messageRepository.save(message);
    await this.conversationRepository.save(conversation);
    await this.domainEventDispatcher.dispatch(conversation.pullDomainEvents());

    this.logger.log(
      `Persisted messageId=${message.id} conversationId=${conversation.id} channel=${message.channel}`,
    );
  }

  private createConversation(payload: MessageSentPayload) {
    if (payload.channel === ChannelType.TELEGRAM && payload.externalChatId) {
      return this.conversationFactory.createTelegramConversation({
        conversationId: payload.conversationId,
        externalChatId: payload.externalChatId,
        participantIds: payload.botId
          ? [payload.authorId, payload.botId]
          : [payload.authorId],
        botId: payload.botId ?? null,
      });
    }

    return this.conversationFactory.createWebConversation({
      conversationId: payload.conversationId,
      participantIds: [payload.authorId],
    });
  }
}
