import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthenticatedUserContext } from '../shared/utils/tenant-scope.util';
import { DashboardService } from './dashboard.service';
import { DashboardQueryDto } from './dto/dashboard.dto';

@ApiTags('Dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly service: DashboardService) {}

  private resolveInstitutionId(
    user: AuthenticatedUserContext,
    requestedInstitutionId?: string,
  ): string | undefined {
    if (user?.roles?.includes('institution_admin')) {
      return user.institutionIds?.[0] ?? '__NO_INSTITUTION__';
    }
    return requestedInstitutionId;
  }

  @Get('overview')
  @Roles('super_admin', 'mesob_admin', 'mesob_manager', 'institution_admin', 'auditor')
  @ApiOperation({ summary: 'Get dashboard overview stats' })
  getOverview(
    @CurrentUser() user: AuthenticatedUserContext,
    @Query() query: DashboardQueryDto,
  ) {
    const iid = this.resolveInstitutionId(user, query.institutionId);
    return this.service.getOverview(iid);
  }

  @Get('weekly-trend')
  @Roles('super_admin', 'mesob_admin', 'mesob_manager', 'institution_admin', 'auditor')
  @ApiOperation({ summary: 'Get weekly queue trend' })
  getWeeklyTrend(
    @CurrentUser() user: AuthenticatedUserContext,
    @Query() query: DashboardQueryDto,
  ) {
    const iid = this.resolveInstitutionId(user, query.institutionId);
    return this.service.getWeeklyTrend(iid);
  }

  @Get('institution-performance')
  @Roles('super_admin', 'mesob_admin', 'mesob_manager', 'auditor')
  getInstitutionPerformance(
    @CurrentUser() user: AuthenticatedUserContext,
    @Query() query: DashboardQueryDto,
  ) {
    const iid = this.resolveInstitutionId(user, query.institutionId);
    return this.service.getInstitutionPerformance(iid);
  }

  @Get('top-services')
  @Roles('super_admin', 'mesob_admin', 'mesob_manager', 'auditor')
  getServiceStats(
    @CurrentUser() user: AuthenticatedUserContext,
    @Query() query: DashboardQueryDto,
  ) {
    const iid = this.resolveInstitutionId(user, query.institutionId);
    return this.service.getServiceStats(iid);
  }
}
