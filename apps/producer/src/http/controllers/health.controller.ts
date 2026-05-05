import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'Producer healthcheck endpoint.' })
  @ApiOkResponse({
    schema: {
      example: {
        ok: true,
        service: 'producer',
        ts: '2026-05-05T15:00:00.000Z',
      },
    },
  })
  ping() {
    return { ok: true, service: 'producer', ts: new Date().toISOString() };
  }
}
