import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDefined,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

class TelegramChatDto {
  @ApiProperty({ example: 123456789 })
  @IsInt()
  id!: number;
}

class TelegramFromDto {
  @ApiProperty({ example: 456789123 })
  @IsInt()
  id!: number;
}

class TelegramMessageDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  message_id!: number;

  @ApiProperty({ example: 'ping', required: false })
  @IsOptional()
  @IsString()
  text?: string;

  @ApiProperty({ type: TelegramChatDto })
  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => TelegramChatDto)
  chat!: TelegramChatDto;

  @ApiProperty({ type: TelegramFromDto })
  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => TelegramFromDto)
  from!: TelegramFromDto;
}

export class TelegramWebhookDto {
  @ApiProperty({ type: TelegramMessageDto, required: false })
  @IsOptional()
  @ValidateNested()
  @Type(() => TelegramMessageDto)
  message?: TelegramMessageDto;
}

export class TelegramWebhookResponseDto {
  @ApiProperty({ example: true })
  ok!: boolean;

  @ApiProperty({ example: false, required: false })
  skipped?: boolean;

  @ApiProperty({
    example: '6ebf0d5a-5f58-4146-84b9-0e4576eafdbb',
    required: false,
  })
  eventId?: string;
}
