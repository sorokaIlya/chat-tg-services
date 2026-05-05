import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { ChannelType, MessageDirection } from '@app/contracts';

export class SendMessageDto {
  @ApiProperty({
    example: '550e8400-e29b-41d4-a716-446655440000',
    description: 'Internal author identifier.',
  })
  @IsUUID()
  authorId!: string;

  @ApiProperty({
    example: 'Hello from operator',
    minLength: 1,
    maxLength: 4096,
  })
  @IsString()
  @MinLength(1)
  @MaxLength(4096)
  body!: string;

  @ApiProperty({ enum: MessageDirection, example: MessageDirection.OUTBOUND })
  @IsEnum(MessageDirection)
  direction!: MessageDirection;

  @ApiProperty({ enum: ChannelType, example: ChannelType.TELEGRAM })
  @IsEnum(ChannelType)
  channel!: ChannelType;

  /** Telegram chat id, present when channel = telegram and direction = outbound. */
  @ApiPropertyOptional({
    example: '123456789',
    description: 'External recipient id for channels like Telegram.',
  })
  @IsOptional()
  @IsString()
  externalChatId?: string;

  @ApiPropertyOptional({
    example: '42',
    description: 'External provider message id, if already known.',
  })
  @IsOptional()
  @IsString()
  externalMessageId?: string;

  @ApiPropertyOptional({
    example: 'bot-main',
    description: 'Bot identifier for inbound/outbound Telegram flows.',
  })
  @IsOptional()
  @IsString()
  botId?: string;
}
