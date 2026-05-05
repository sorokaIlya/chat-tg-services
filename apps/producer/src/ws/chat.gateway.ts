import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { ChannelType, MessageDirection } from '@app/contracts';
import { PublishMessageService } from '../application/services/publish-message.service';

@WebSocketGateway({ cors: true, namespace: '/chat' })
export class ChatGateway {
  @WebSocketServer()
  server!: Server;

  constructor(private readonly publishMessage: PublishMessageService) {}

  @SubscribeMessage('joinConversation')
  async joinConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { conversationId: string },
  ) {
    await client.join(payload.conversationId);
    return { joined: payload.conversationId };
  }

  @SubscribeMessage('sendMessage')
  async sendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    payload: { conversationId: string; authorId: string; body: string },
  ) {
    const result = await this.publishMessage.execute({
      conversationId: payload.conversationId,
      authorId: payload.authorId,
      body: payload.body,
      direction: MessageDirection.OUTBOUND,
      channel: ChannelType.WEB,
      externalChatId: null,
      externalMessageId: null,
      botId: null,
    });

    this.server.to(payload.conversationId).emit('messageAccepted', result);
    return { ok: true, ...result, socketId: client.id };
  }
}
