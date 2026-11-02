import { Controller, Get, Post, Put, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ComplaintsService } from './complaints.service';
import { Public, Roles } from '../../common/decorators/auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PrismaService } from '../../prisma/prisma.service';

@ApiTags('Complaints')
@Controller('complaints')
export class ComplaintsController {
  constructor(
    private service: ComplaintsService,
    private prisma: PrismaService,
  ) {}

  @Public()
  @Post()
  @ApiOperation({ summary: 'Submit a complaint (public or authenticated)' })
  async submit(@Body() dto: any, @CurrentUser() user: any) {
    let profileId = null;
    if (user && !dto.isAnonymous) {
      const profile = await this.prisma.citizenProfile.findUnique({ where: { userId: user.id } });
      profileId = profile?.id;
    }
    return this.service.submit(profileId, dto);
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
  findAll(@Query() query: any) {
    return this.service.findAll(query);
  }

  @Put(':id/status')
  @Roles('super_admin', 'mesob_admin', 'institution_admin', 'service_officer')
  @ApiOperation({ summary: 'Update complaint status' })
  updateStatus(@Param('id') id: string, @Body() dto: any, @CurrentUser() user: any) {
    return this.service.updateStatus(id, { ...dto, changedById: user.id });
  }
}
