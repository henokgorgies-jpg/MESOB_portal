import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { Roles } from '../../common/decorators/auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private service: DashboardService) {}

  @Get('overview')
  @Roles('super_admin', 'mesob_admin', 'mesob_manager', 'institution_admin', 'auditor')
  @ApiOperation({ summary: 'Get dashboard overview stats' })
  getOverview(@CurrentUser() user: any, @Query('institutionId') institutionId: string) {
    const iid = user.roles.includes('institution_admin')
      ? user.institutionIds?.[0]
      : institutionId;
    return this.service.getOverview(iid);
  }

  @Get('weekly-trend')
  @Roles('super_admin', 'mesob_admin', 'mesob_manager', 'institution_admin', 'auditor')
  getWeeklyTrend() {
    return this.service.getWeeklyTrend();
  }

  @Get('institution-performance')
  @Roles('super_admin', 'mesob_admin', 'mesob_manager', 'auditor')
  getInstitutionPerformance() {
    return this.service.getInstitutionPerformance();
  }

  @Get('top-services')
  @Roles('super_admin', 'mesob_admin', 'mesob_manager', 'auditor')
  getServiceStats() {
    return this.service.getServiceStats();
  }
}
