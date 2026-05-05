import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface TelegramSendMessageResponse {
  ok: boolean;
  result?: { message_id: number };
  description?: string;
  error_code?: number;
  parameters?: { retry_after?: number };
}

@Injectable()
export class TelegramBotApiClient {
  private readonly logger = new Logger(TelegramBotApiClient.name);
  private readonly token: string;
  private readonly base: string;

  constructor(config: ConfigService) {
    this.token = config.getOrThrow<string>('TELEGRAM_BOT_TOKEN');
    this.base = config.get<string>('TELEGRAM_API_BASE', 'https://api.telegram.org');
  }

  async sendMessage(chatId: string, text: string): Promise<{ messageId: number }> {
    const url = `${this.base}/bot${this.token}/sendMessage`;
    const body = JSON.stringify({ chat_id: chatId, text });

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
    });

    const json = (await res.json()) as TelegramSendMessageResponse;

    if (!res.ok || !json.ok) {
      const retryAfter = json.parameters?.retry_after;
      const reason = `Telegram API error: status=${res.status} code=${json.error_code} desc=${json.description}`;
      this.logger.warn(reason);
      throw new TelegramApiError(reason, retryAfter);
    }

    return { messageId: json.result!.message_id };
  }
}

export class TelegramApiError extends Error {
  constructor(
    message: string,
    public readonly retryAfterSec?: number,
  ) {
    super(message);
    this.name = 'TelegramApiError';
  }
}
