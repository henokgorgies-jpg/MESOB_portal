import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { CmsService } from './cms.service';
import { Public, Roles } from '../../common/decorators/auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('CMS')
@Controller('cms')
export class CmsController {
  constructor(private service: CmsService) {}

  @Public()
  @Get('news')
  getNews(@Query() q: any) { return this.service.getNews(q); }

  @Public()
  @Get('news/:slug')
  getNewsItem(@Param('slug') slug: string) { return this.service.getNewsItem(slug); }

  @Post('news')
  @Roles('super_admin', 'mesob_admin', 'content_editor')
  createNews(@Body() dto: any, @CurrentUser() user: any) {
    return this.service.createNews(dto, user.id);
  }

  @Put('news/:id')
  @Roles('super_admin', 'mesob_admin', 'content_editor')
  updateNews(@Param('id') id: string, @Body() dto: any) {
    return this.service.updateNews(id, dto);
  }

  @Public()
  @Get('banners')
  getBanners() { return this.service.getBanners(); }

  @Post('banners')
  @Roles('super_admin', 'mesob_admin', 'content_editor')
  createBanner(@Body() dto: any) { return this.service.createBanner(dto); }

  @Put('banners/:id')
  @Roles('super_admin', 'mesob_admin', 'content_editor')
  updateBanner(@Param('id') id: string, @Body() dto: any) { return this.service.updateBanner(id, dto); }

  @Delete('banners/:id')
  @Roles('super_admin', 'mesob_admin')
  deleteBanner(@Param('id') id: string) { return this.service.deleteBanner(id); }

  @Public()
  @Get('faqs')
  getFaqs() { return this.service.getFaqs(); }

  @Post('faqs')
  @Roles('super_admin', 'mesob_admin', 'content_editor')
  createFaq(@Body() dto: any) { return this.service.createFaq(dto); }

  @Public()
  @Get('announcements')
  getAnnouncements(@Query() q: any) { return this.service.getAnnouncements(q); }

  @Post('announcements')
  @Roles('super_admin', 'mesob_admin', 'content_editor')
  createAnnouncement(@Body() dto: any, @CurrentUser() user: any) {
    return this.service.createAnnouncement(dto, user.id);
  }

  @Public()
  @Get('pages/:slug')
  getPage(@Param('slug') slug: string) { return this.service.getPage(slug); }

  @Public()
  @Get('stats')
  @ApiOperation({ summary: 'Get public center statistics' })
  getStats() { return this.service.getPublicStats(); }
}
