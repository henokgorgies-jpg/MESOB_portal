import { Controller, Post, Body, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { IntegrationsService } from './integrations.service';
import { Roles } from '../../common/decorators/auth.decorator';

@ApiTags('Integrations')
@ApiBearerAuth()
@Controller('integrations')
export class IntegrationsController {
  constructor(private service: IntegrationsService) {}

  @Get('status')
  @Roles('super_admin', 'mesob_admin')
  @ApiOperation({ summary: 'Check status of external integration adapters' })
  getStatus() {
    return {
      nationalMesob: { connected: false, mode: 'OFFLINE_READY' },
      faydaNationalId: { connected: false, mode: 'ADAPTER_CONFIGURED' },
      telebirr: { connected: false, mode: 'ADAPTER_CONFIGURED' },
      cbe: { connected: false, mode: 'ADAPTER_CONFIGURED' },
      smsGateway: { connected: false, mode: 'OFFLINE_SIMULATION' },
    };
  }

  @Post('verify-fayda')
  @Roles('super_admin', 'service_officer', 'reception_officer')
  @ApiOperation({ summary: 'Verify citizen national ID via Fayda adapter' })
  verifyFayda(@Body() body: { nationalId: string; consentToken: string }) {
    return this.service.verifyId(body.nationalId, body.consentToken);
  }
}
