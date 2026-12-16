import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public, Roles } from '../../common/decorators/auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthenticatedUserContext } from '../shared/utils/tenant-scope.util';
import {
  CreateInstitutionDto,
  InstitutionsQueryDto,
  UpdateInstitutionDto,
} from './dto/institutions.dto';
import { InstitutionsService } from './institutions.service';

@ApiTags('Institutions')
@Controller('institutions')
export class InstitutionsController {
  constructor(private readonly service: InstitutionsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List all institutions (public)' })
  findAll(@Query() query: InstitutionsQueryDto) {
    return this.service.findAll(query);
  }

  @Get('admin/all')
  @Roles('super_admin', 'mesob_admin', 'mesob_manager', 'institution_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List institutions for admin console (includes inactive within scope)' })
  findAllAdmin(
    @Query() query: InstitutionsQueryDto,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.service.findAllAdmin(query, user);
  }

  @Public()
  @Get(':slug')
  @ApiOperation({ summary: 'Get institution by slug (public)' })
  findOne(@Param('slug') slug: string) {
    return this.service.findBySlug(slug);
  }

  @Post()
  @Roles('super_admin', 'mesob_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create institution (admin)' })
  create(
    @Body() dto: CreateInstitutionDto,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.service.create(dto, user);
  }

  @Put(':id')
  @Roles('super_admin', 'mesob_admin', 'institution_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update institution' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateInstitutionDto,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.service.update(id, dto, user);
  }

  @Delete(':id')
  @Roles('super_admin', 'mesob_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete institution (soft)' })
  remove(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.service.remove(id, user);
  }
}
