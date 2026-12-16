import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public, Roles, SkipCsrf } from '../../common/decorators/auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthenticatedUserContext } from '../shared/utils/tenant-scope.util';
import { CmsService } from './cms.service';
import {
  CreateAnnouncementDto,
  CreateBannerDto,
  CreateContactInquiryDto,
  CreateFaqDto,
  CreateNewsCommentDto,
  CreateNewsDto,
  CreatePageDto,
  GetAdminCommentsQueryDto,
  GetAdminNewsQueryDto,
  GetAnnouncementsQueryDto,
  GetNewsQueryDto,
  UpdateBannerDto,
  UpdateContactInquiryStatusDto,
  UpdateNewsCommentStatusDto,
  UpdateNewsDto,
  UpdatePageDto,
} from './dto/cms.dto';
import { SkipThrottle, Throttle } from '@nestjs/throttler';

@ApiTags('CMS')
@Controller('cms')
export class CmsController {
  constructor(private readonly service: CmsService) {}

  @Public()
  @Get('news')
  getNews(@Query() q: GetNewsQueryDto) {
    return this.service.getNews(q);
  }

  @Get('admin/news')
  @Roles('super_admin', 'mesob_admin', 'content_editor')
  getAdminNews(@Query() q: GetAdminNewsQueryDto) {
    return this.service.getAdminNews(q);
  }

  @Get('news/:slug/comments')
  @Public()
  getNewsComments(@Param('slug') slug: string) {
    return this.service.getNewsComments(slug);
  }

  @Post('news/:slug/comments')
  @Roles('citizen')
  createNewsComment(
    @Param('slug') slug: string,
    @Body() dto: CreateNewsCommentDto,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.service.createNewsComment(slug, user.id, dto.content);
  }

  @Public()
  @Get('news/:slug')
  getNewsItem(@Param('slug') slug: string) {
    return this.service.getNewsItem(slug);
  }

  @Post('news')
  @Roles('super_admin', 'mesob_admin', 'content_editor')
  createNews(@Body() dto: CreateNewsDto, @CurrentUser() user: AuthenticatedUserContext) {
    return this.service.createNews(dto, user.id);
  }

  @Put('news/:id')
  @Roles('super_admin', 'mesob_admin', 'content_editor')
  updateNews(
    @Param('id') id: string,
    @Body() dto: UpdateNewsDto,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.service.updateNews(id, dto, user.id);
  }

  @Get('comments')
  @Roles('super_admin', 'mesob_admin', 'content_editor')
  getAdminComments(@Query() q: GetAdminCommentsQueryDto) {
    return this.service.getAdminComments(q);
  }

  @Put('comments/:id/status')
  @Roles('super_admin', 'mesob_admin', 'content_editor')
  updateNewsCommentStatus(
    @Param('id') id: string,
    @Body() dto: UpdateNewsCommentStatusDto,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.service.updateNewsCommentStatus(id, dto.status, user.id);
  }

  @Public()
  @Get('banners')
  getBanners() {
    return this.service.getBanners();
  }

  @Post('banners')
  @Roles('super_admin', 'mesob_admin', 'content_editor')
  createBanner(@Body() dto: CreateBannerDto, @CurrentUser() user: AuthenticatedUserContext) {
    return this.service.createBanner(dto, user.id);
  }

  @Put('banners/:id')
  @Roles('super_admin', 'mesob_admin', 'content_editor')
  updateBanner(
    @Param('id') id: string,
    @Body() dto: UpdateBannerDto,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.service.updateBanner(id, dto, user.id);
  }

  @Delete('banners/:id')
  @Roles('super_admin', 'mesob_admin')
  deleteBanner(@Param('id') id: string, @CurrentUser() user: AuthenticatedUserContext) {
    return this.service.deleteBanner(id, user.id);
  }

  @Public()
  @Get('faqs')
  getFaqs() {
    return this.service.getFaqs();
  }

  @Post('faqs')
  @Roles('super_admin', 'mesob_admin', 'content_editor')
  createFaq(@Body() dto: CreateFaqDto, @CurrentUser() user: AuthenticatedUserContext) {
    return this.service.createFaq(dto, user.id);
  }

  @Public()
  @Get('announcements')
  getAnnouncements(@Query() q: GetAnnouncementsQueryDto) {
    return this.service.getAnnouncements(q);
  }

  @Post('announcements')
  @Roles('super_admin', 'mesob_admin', 'content_editor')
  createAnnouncement(
    @Body() dto: CreateAnnouncementDto,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.service.createAnnouncement(dto, user.id);
  }

  @Public()
  @Get('pages/:slug')
  getPage(@Param('slug') slug: string) {
    return this.service.getPage(slug);
  }

  @Get('pages')
  @Roles('super_admin', 'mesob_admin', 'content_editor')
  getPages() {
    return this.service.getPages();
  }

  @Post('pages')
  @Roles('super_admin', 'mesob_admin', 'content_editor')
  createPage(@Body() dto: CreatePageDto, @CurrentUser() user: AuthenticatedUserContext) {
    return this.service.createPage(dto, user.id);
  }

  @Put('pages/:id')
  @Roles('super_admin', 'mesob_admin', 'content_editor')
  updatePage(
    @Param('id') id: string,
    @Body() dto: UpdatePageDto,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.service.updatePage(id, dto, user.id);
  }

  @Public()
  @Get('stats')
  @ApiOperation({ summary: 'Get public center statistics' })
  getStats() {
    return this.service.getPublicStats();
  }

  @Public()
  @SkipCsrf()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('inquiries')
  @ApiOperation({ summary: 'Submit a public contact inquiry' })
  createInquiry(@Body() dto: CreateContactInquiryDto) {
    return this.service.createInquiry(dto);
  }

  @Get('inquiries')
  @Roles('super_admin', 'mesob_admin', 'mesob_manager')
  @ApiOperation({ summary: 'List public contact inquiries (admin)' })
  getInquiries() {
    return this.service.getInquiries();
  }

  @Put('inquiries/:id/status')
  @Roles('super_admin', 'mesob_admin', 'mesob_manager')
  @ApiOperation({ summary: 'Update contact inquiry status (admin)' })
  updateInquiryStatus(
    @Param('id') id: string,
    @Body() dto: UpdateContactInquiryStatusDto,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.service.updateInquiryStatus(id, dto, user.id);
  }
}
