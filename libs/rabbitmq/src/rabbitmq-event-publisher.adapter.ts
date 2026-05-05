import { Injectable } from '@nestjs/common';
import { AnyEventEnvelope } from '@app/contracts';
import { EventPublisher, PublishParams } from '@app/messaging';
import { RabbitMqPublisherService } from './rabbitmq-publisher.service';

@Injectable()
export class RabbitMqEventPublisherAdapter implements EventPublisher {
  constructor(private readonly publisher: RabbitMqPublisherService) {}

  publish<TEnvelope extends AnyEventEnvelope>(
    envelope: TEnvelope,
    params: PublishParams,
  ): Promise<void> {
    return this.publisher.publish(envelope, {
      routingKey: params.topic,
    });
  }
}
