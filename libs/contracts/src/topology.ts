/**
 * Broker-agnostic event topics and logical consumers.
 * Concrete broker adapters map these names to exchanges/queues/streams.
 */
export const EventTopics = {
  ChatMessageOutbound: 'chat.message.outbound',
  ChatTelegramUpdate: 'chat.telegram.update',
  NotificationRequested: 'notification.requested',
} as const;

export type EventTopic = (typeof EventTopics)[keyof typeof EventTopics];

export const ConsumerGroups = {
  ChatPersister: 'chat.persister',
  Notifier: 'notifier',
} as const;

export type ConsumerGroup = (typeof ConsumerGroups)[keyof typeof ConsumerGroups];

export const ConsumerTopicBindings: Record<ConsumerGroup, EventTopic[]> = {
  [ConsumerGroups.ChatPersister]: [
    EventTopics.ChatMessageOutbound,
    EventTopics.ChatTelegramUpdate,
  ],
  [ConsumerGroups.Notifier]: [EventTopics.NotificationRequested],
};
