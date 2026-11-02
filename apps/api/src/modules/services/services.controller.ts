import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ServicesService } from './services.service';
import { Public, Roles } from '../../common/decorators/auth.decorator';

@ApiTags('Services')
@Controller('services')
export class ServicesController {
  constructor(private service: ServicesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List services (public)' })
  findAll(@Query() query: any) {
    return this.service.findAll(query);
  }

  @Public()
  @Get('categories')
  @ApiOperation({ summary: 'Get service categories' })
  getCategories() {
    return this.service.getCategories();
  }

  @Public()
  @Get(':slug')
  @ApiOperation({ summary: 'Get service by slug' })
  findOne(@Param('slug') slug: string) {
    return this.service.findBySlug(slug);
  }

  @Post()
  @Roles('super_admin', 'mesob_admin', 'institution_admin')
  create(@Body() dto: any) {
    return this.service.create(dto);
  }

  @Put(':id')
  @Roles('super_admin', 'mesob_admin', 'institution_admin')
  update(@Param('id') id: string, @Body() dto: any) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @Roles('super_admin', 'mesob_admin')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
