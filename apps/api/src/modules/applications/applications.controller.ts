import { Controller, Get, Post, Put, Body, Param, Query, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ApplicationsService } from './applications.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/auth.decorator';
import { PrismaService } from '../../prisma/prisma.service';

@ApiTags('Applications')
@ApiBearerAuth()
@Controller('applications')
export class ApplicationsController {
  constructor(
    private service: ApplicationsService,
    private prisma: PrismaService,
  ) {}

  @Get('my')
  @ApiOperation({ summary: 'Get my applications (citizen)' })
  async myApplications(@CurrentUser() user: any, @Query() query: any) {
    const profile = await this.prisma.citizenProfile.findUnique({ where: { userId: user.id } });
    return this.service.findMine(profile.id, query);
  }

  @Get('my/:id')
  async myApplication(@CurrentUser() user: any, @Param('id') id: string) {
    const profile = await this.prisma.citizenProfile.findUnique({ where: { userId: user.id } });
    return this.service.findOne(id, profile.id);
  }

  @Post()
  @ApiOperation({ summary: 'Create new application' })
  async create(@CurrentUser() user: any, @Body() dto: any) {
    const profile = await this.prisma.citizenProfile.findUnique({ where: { userId: user.id } });
    return this.service.create(profile.id, dto);
  }

  @Put(':id/submit')
  @ApiOperation({ summary: 'Submit application' })
  async submit(@CurrentUser() user: any, @Param('id') id: string) {
    const profile = await this.prisma.citizenProfile.findUnique({ where: { userId: user.id } });
    return this.service.submit(id, profile.id);
  }

  @Get()
  @Roles('super_admin', 'mesob_admin', 'mesob_manager', 'institution_admin', 'service_officer')
  @ApiOperation({ summary: 'List all applications (staff)' })
  findAll(@Query() query: any) {
    return this.service.findAll(query);
  }

  @Put(':id/status')
  @Roles('super_admin', 'mesob_admin', 'institution_admin', 'service_officer')
  @ApiOperation({ summary: 'Update application status (staff)' })
  updateStatus(@Param('id') id: string, @Body() dto: any, @CurrentUser() user: any) {
    return this.service.updateStatus(id, { ...dto, changedById: user.id });
  }
}
