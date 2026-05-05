import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { SendMessageDto } from '../dto/send-message.dto';
import { SendMessageResponseDto } from '../dto/send-message.response';
import { PublishMessageService } from '../../application/services/publish-message.service';

@ApiTags('chat')
@Controller('chat')
export class ChatController {
  constructor(private readonly publishMessageService: PublishMessageService) {}

  @Post(':conversationId/messages')
  @HttpCode(202)
  @ApiOperation({ summary: 'Publish a chat message event into the messaging pipeline.' })
  @ApiParam({
    name: 'conversationId',
    example: 'c1',
    description: 'Internal conversation identifier.',
  })
  @ApiBody({ type: SendMessageDto })
  @ApiAcceptedResponse({ type: SendMessageResponseDto })
  async sendMessage(
    @Param('conversationId') conversationId: string,
    @Body() dto: SendMessageDto,
  ) {
    const result = await this.publishMessageService.execute({
      conversationId,
      authorId: dto.authorId,
      body: dto.body,
      direction: dto.direction,
      channel: dto.channel,
      externalChatId: dto.externalChatId ?? null,
      externalMessageId: dto.externalMessageId ?? null,
      botId: dto.botId ?? null,
    });

    return {
      accepted: true,
      messageId: result.messageId,
      eventId: result.eventId,
    };
  }
}
