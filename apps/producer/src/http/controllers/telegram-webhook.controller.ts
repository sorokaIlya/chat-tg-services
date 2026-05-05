import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import {
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { PublishTelegramUpdateService } from '../../application/services/publish-telegram-update.service';
import {
  TelegramWebhookDto,
  TelegramWebhookResponseDto,
} from '../dto/telegram-webhook.dto';

@ApiTags('telegram')
@Controller('telegram')
export class TelegramWebhookController {
  constructor(private readonly publishTelegramUpdate: PublishTelegramUpdateService) {}

  @Post(':botId/webhook')
  @HttpCode(200)
  @ApiOperation({ summary: 'Receive a Telegram webhook and publish it as an internal event.' })
  @ApiParam({
    name: 'botId',
    example: 'bot-main',
    description: 'Internal bot identifier used for correlation.',
  })
  @ApiBody({ type: TelegramWebhookDto })
  @ApiOkResponse({ type: TelegramWebhookResponseDto })
  async handleWebhook(
    @Param('botId') botId: string,
    @Body() update: TelegramWebhookDto,
  ) {
    if (!update?.message?.text) {
      return { ok: true, skipped: true };
    }

    const result = await this.publishTelegramUpdate.execute({
      botId,
      externalChatId: String(update.message.chat.id),
      externalUserId: String(update.message.from.id),
      externalMessageId: String(update.message.message_id),
      text: update.message.text,
    });

    return { ok: true, eventId: result.eventId };
  }
}
