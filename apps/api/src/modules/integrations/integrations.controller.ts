import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthenticatedUserContext } from '../shared/utils/tenant-scope.util';
import { VerifyFaydaDto } from './dto/integrations.dto';
import { IntegrationsService } from './integrations.service';

@ApiTags('Integrations')
@ApiBearerAuth()
@Controller('integrations')
export class IntegrationsController {
  constructor(private readonly service: IntegrationsService) {}

  @Get('status')
  @Roles('super_admin', 'mesob_admin')
  @ApiOperation({ summary: 'Check status of external integration adapters' })
  getStatus() {
    return this.service.getAdapterStatus();
  }

  @Post('verify-fayda')
  @Roles('super_admin', 'service_officer', 'reception_officer')
  @ApiOperation({ summary: 'Verify citizen national ID via Fayda adapter' })
  verifyFayda(
    @Body() body: VerifyFaydaDto,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.service.verifyId(body.nationalId, body.consentToken, user?.id);
  }
}
