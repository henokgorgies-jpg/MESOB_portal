import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public, Roles } from '../../common/decorators/auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthenticatedUserContext } from '../shared/utils/tenant-scope.util';
import { CreateServiceDto, ServicesQueryDto, UpdateServiceDto } from './dto/services.dto';
import { ServicesService } from './services.service';

@ApiTags('Services')
@Controller('services')
export class ServicesController {
  constructor(private readonly service: ServicesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List services (public)' })
  findAll(@Query() query: ServicesQueryDto) {
    return this.service.findAll(query);
  }

  @Public()
  @Get('categories')
  @ApiOperation({ summary: 'Get service categories' })
  getCategories() {
    return this.service.getCategories();
  }

  @Get('admin/all')
  @Roles('super_admin', 'mesob_admin', 'mesob_manager', 'institution_admin')
  @ApiOperation({ summary: 'List services for admin console (includes inactive within scope)' })
  findAllAdmin(
    @Query() query: ServicesQueryDto,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.service.findAllAdmin(query, user);
  }

  @Public()
  @Get(':slug')
  @ApiOperation({ summary: 'Get service by slug' })
  findOne(@Param('slug') slug: string) {
    return this.service.findBySlug(slug);
  }

  @Post()
  @Roles('super_admin', 'mesob_admin', 'institution_admin')
  create(@Body() dto: CreateServiceDto, @CurrentUser() user: AuthenticatedUserContext) {
    return this.service.create(dto, user);
  }

  @Put(':id')
  @Roles('super_admin', 'mesob_admin', 'institution_admin')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateServiceDto,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.service.update(id, dto, user);
  }

  @Delete(':id')
  @Roles('super_admin', 'mesob_admin')
  remove(@Param('id') id: string, @CurrentUser() user: AuthenticatedUserContext) {
    return this.service.remove(id, user);
  }
}
