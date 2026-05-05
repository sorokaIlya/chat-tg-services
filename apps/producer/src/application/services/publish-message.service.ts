import { Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import {
  ChannelType,
  EventTopics,
  MESSAGE_SENT_EVENT_TYPE,
  MessageDirection,
  MessageSentEnvelope,
} from '@app/contracts';
import {
  EVENT_PUBLISHER,
  EventPublisher,
} from '@app/messaging';
import { Inject } from '@nestjs/common';

export interface PublishMessageInput {
  conversationId: string;
  authorId: string;
  body: string;
  direction: MessageDirection;
  channel: ChannelType;
  externalChatId: string | null;
  externalMessageId: string | null;
  botId: string | null;
}

export interface PublishMessageResult {
  messageId: string;
  eventId: string;
}

/**
 * Producer-side application service. Pure orchestration:
 *  - mints a domain messageId (UUID)
 *  - mints an envelope eventId (UUID, used for idempotency on the consumer side)
 *  - hands off to the RabbitMQ publisher (with confirms + retry)
 *
 * No persistence here on purpose: producer is stateless, the consumer owns state.
 */
@Injectable()
export class PublishMessageService {
  constructor(
    @Inject(EVENT_PUBLISHER)
    private readonly publisher: EventPublisher,
  ) {}

  async execute(input: PublishMessageInput): Promise<PublishMessageResult> {
    const messageId = uuidv4();
    const eventId = uuidv4();

    const envelope: MessageSentEnvelope = {
      eventId,
      occurredAt: new Date().toISOString(),
      type: MESSAGE_SENT_EVENT_TYPE,
      version: 1,
      attempt: 0,
      payload: {
        messageId,
        conversationId: input.conversationId,
        authorId: input.authorId,
        body: input.body,
        direction: input.direction,
        channel: input.channel,
        externalChatId: input.externalChatId,
        externalMessageId: input.externalMessageId,
        botId: input.botId,
      },
    };

    await this.publisher.publish(envelope, {
      topic: EventTopics.ChatMessageOutbound,
    });

    return { messageId, eventId };
  }
}
