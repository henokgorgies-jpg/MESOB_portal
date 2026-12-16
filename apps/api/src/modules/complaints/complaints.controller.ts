import { Body, Controller, ForbiddenException, Get, Param, Post, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public, Roles } from '../../common/decorators/auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUserContext } from '../shared/utils/tenant-scope.util';
import { ComplaintsService } from './complaints.service';
import {
  ComplaintsQueryDto,
  CreateComplaintDto,
  UpdateComplaintStatusDto,
} from './dto/complaints.dto';

@ApiTags('Complaints')
@Controller('complaints')
export class ComplaintsController {
  constructor(
    private readonly service: ComplaintsService,
    private readonly prisma: PrismaService,
  ) {}

  @Public()
  @Post()
  @ApiOperation({ summary: 'Submit a complaint (public or authenticated)' })
  async submit(
    @Body() dto: CreateComplaintDto,
    @CurrentUser() user?: AuthenticatedUserContext,
  ) {
    let profileId: string | null = null;
    if (user && !dto.isAnonymous) {
      const profile = await this.prisma.citizenProfile.findUnique({ where: { userId: user.id } });
      profileId = profile?.id ?? null;
    }
    return this.service.submit(profileId, dto, dto.isAnonymous ? undefined : user?.id);
  }

  @Get('my')
  @Roles('citizen')
  @ApiOperation({ summary: 'List authenticated citizen non-anonymous complaints' })
  async findMine(
    @Query() query: ComplaintsQueryDto,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    const profile = await this.prisma.citizenProfile.findUnique({ where: { userId: user.id } });
    if (!profile) {
      throw new ForbiddenException('Citizen profile required');
    }
    return this.service.findMine(profile.id, query);
  }

  @Public()
  @Get('track/:ref')
  @ApiOperation({ summary: 'Track complaint by reference number' })
  track(@Param('ref') ref: string) {
    return this.service.track(ref);
  }

  @Get()
  @Roles('super_admin', 'mesob_admin', 'mesob_manager', 'institution_admin')
  @ApiOperation({ summary: 'List all complaints (staff)' })
  findAll(
    @Query() query: ComplaintsQueryDto,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.service.findAll(query, user);
  }

  @Put(':id/status')
  @Roles('super_admin', 'mesob_admin', 'institution_admin', 'service_officer')
  @ApiOperation({ summary: 'Update complaint status' })
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateComplaintStatusDto,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.service.updateStatus(id, dto, user);
  }
}
