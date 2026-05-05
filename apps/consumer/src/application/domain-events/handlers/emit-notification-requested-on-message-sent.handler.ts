import { Inject, Injectable, Logger } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import {
  EventTopics,
  MessageDirection,
  NOTIFICATION_REQUESTED_EVENT_TYPE,
  NotificationRequestedEnvelope,
} from '@app/contracts';
import {
  EVENT_PUBLISHER,
  EventPublisher,
} from '@app/messaging';
import { MessageSentDomainEvent } from '../../../domain/events/message-sent.event';
import {
  CONVERSATION_REPOSITORY,
  ConversationRepository,
} from '../../../domain/repositories/conversation.repository';
import {
  MESSAGE_REPOSITORY,
  MessageRepository,
} from '../../../domain/repositories/message.repository';
import { DomainEventHandler } from '../domain-event-handler.interface';

@Injectable()
export class EmitNotificationRequestedOnMessageSentHandler
  implements DomainEventHandler<MessageSentDomainEvent>
{
  private readonly logger = new Logger(
    EmitNotificationRequestedOnMessageSentHandler.name,
  );

  readonly eventName = 'chat.message_sent' as const;

  constructor(
    @Inject(CONVERSATION_REPOSITORY)
    private readonly conversationRepository: ConversationRepository,
    @Inject(MESSAGE_REPOSITORY)
    private readonly messageRepository: MessageRepository,
    @Inject(EVENT_PUBLISHER)
    private readonly publisher: EventPublisher,
  ) {}

  async handle(event: MessageSentDomainEvent): Promise<void> {
    const [conversation, message] = await Promise.all([
      this.conversationRepository.findById(event.conversationId),
      this.messageRepository.findById(event.messageId),
    ]);

    if (!conversation || !message) {
      throw new Error(
        `Cannot handle ${event.eventName}: conversation=${event.conversationId} or message=${event.messageId} not found`,
      );
    }

    if (
      message.direction !== MessageDirection.OUTBOUND
    ) {
      return;
    }

    const targetBinding = conversation.channelBindings.find(
      (binding) => binding.channel === message.channel,
    );

    if (!targetBinding) {
      this.logger.warn(
        `Skipping notification for messageId=${message.id}: conversationId=${conversation.id} has no binding for channel=${message.channel}`,
      );
      return;
    }

    const envelope: NotificationRequestedEnvelope = {
      eventId: uuidv4(),
      occurredAt: new Date().toISOString(),
      type: NOTIFICATION_REQUESTED_EVENT_TYPE,
      version: 1,
      attempt: 0,
      payload: {
        channel: message.channel,
        recipient: targetBinding.externalChatId,
        text: message.body,
        sourceMessageId: message.id,
      },
    };

    await this.publisher.publish(envelope, {
      topic: EventTopics.NotificationRequested,
    });

    this.logger.log(
      `Emitted notification.requested eventId=${envelope.eventId} for channel=${message.channel} messageId=${message.id} conversationId=${conversation.id}`,
    );
  }
}
