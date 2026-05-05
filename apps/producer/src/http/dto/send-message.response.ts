import { ApiProperty } from '@nestjs/swagger';

export class SendMessageResponseDto {
  @ApiProperty({ example: true })
  accepted!: boolean;

  @ApiProperty({ example: '8b31e1e8-f315-4c5b-ab88-35afeb0d7762' })
  messageId!: string;

  @ApiProperty({ example: '6ebf0d5a-5f58-4146-84b9-0e4576eafdbb' })
  eventId!: string;
}
