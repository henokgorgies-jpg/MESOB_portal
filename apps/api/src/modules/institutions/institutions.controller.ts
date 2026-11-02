import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { InstitutionsService } from './institutions.service';
import { Public } from '../../common/decorators/auth.decorator';
import { Roles } from '../../common/decorators/auth.decorator';

@ApiTags('Institutions')
@Controller('institutions')
export class InstitutionsController {
  constructor(private service: InstitutionsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List all institutions (public)' })
  findAll(@Query() query: any) {
    return this.service.findAll(query);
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
  create(@Body() dto: any) {
    return this.service.create(dto);
  }

  @Put(':id')
  @Roles('super_admin', 'mesob_admin', 'institution_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update institution' })
  update(@Param('id') id: string, @Body() dto: any) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @Roles('super_admin', 'mesob_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete institution (soft)' })
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
