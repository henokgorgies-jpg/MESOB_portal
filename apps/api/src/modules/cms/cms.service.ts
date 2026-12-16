import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ContentStatus, Prisma } from '@prisma/client';
import * as crypto from 'node:crypto';
import { AuditService } from '../../common/services/audit.service';
import { sanitizeHtml } from '../../common/utils/html-sanitizer';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateAnnouncementDto,
  CreateBannerDto,
  CreateContactInquiryDto,
  CreateFaqDto,
  CreateNewsDto,
  CreatePageDto,
  GetAdminCommentsQueryDto,
  GetAdminNewsQueryDto,
  GetAnnouncementsQueryDto,
  GetNewsQueryDto,
  UpdateBannerDto,
  UpdateContactInquiryStatusDto,
  UpdateNewsDto,
  UpdatePageDto,
} from './dto/cms.dto';

@Injectable()
export class CmsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  // News
  async getNews(query: GetNewsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 12;
    const skip = (page - 1) * limit;

    const where: Prisma.NewsWhereInput = { status: ContentStatus.PUBLISHED };
    if (query.featured === 'true') where.isFeatured = true;
    if (query.search) {
      where.OR = [
        { titleEn: { contains: query.search, mode: 'insensitive' } },
        { titleAm: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [total, data] = await this.prisma.$transaction([
      this.prisma.news.count({ where }),
      this.prisma.news.findMany({
        where,
        orderBy: [{ isFeatured: 'desc' }, { publishedAt: 'desc' }],
        skip,
        take: limit,
      }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getAdminNews(query: GetAdminNewsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Prisma.NewsWhereInput = {};
    if (query.status) where.status = query.status;
    if (query.search) {
      where.OR = [
        { titleEn: { contains: query.search, mode: 'insensitive' } },
        { titleAm: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [total, data] = await this.prisma.$transaction([
      this.prisma.news.count({ where }),
      this.prisma.news.findMany({
        where,
        orderBy: [{ updatedAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getNewsItem(slug: string) {
    const item = await this.prisma.news.findFirst({
      where: { slug, status: ContentStatus.PUBLISHED },
    });
    if (!item) {
      throw new NotFoundException('News article not found');
    }
    await this.prisma.news.update({
      where: { id: item.id },
      data: { viewCount: { increment: 1 } },
    });
    return item;
  }

  async createNews(dto: CreateNewsDto, createdById: string) {
    const baseSlug =
      dto.titleEn
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '') || 'news';
    const slug = `${baseSlug}-${Date.now()}`;
    const status = dto.status ?? ContentStatus.DRAFT;

    const created = await this.prisma.news.create({
      data: {
        slug,
        titleAm: dto.titleAm.trim(),
        titleEn: dto.titleEn.trim(),
        summaryAm: dto.summaryAm ?? null,
        summaryEn: dto.summaryEn ?? null,
        contentAm: dto.contentAm !== undefined ? sanitizeHtml(dto.contentAm) : null,
        contentEn: dto.contentEn !== undefined ? sanitizeHtml(dto.contentEn) : null,
        coverImage: dto.coverImage ?? null,
        tags: dto.tags ?? [],
        isFeatured: dto.isFeatured ?? false,
        status,
        publishedAt: status === ContentStatus.PUBLISHED ? new Date() : null,
        createdById,
      },
    });

    await this.auditService.log({
      userId: createdById,
      action: 'CMS_NEWS_CREATED',
      resource: 'news',
      resourceId: created.id,
      newValues: { slug: created.slug, status: created.status },
    });

    return created;
  }

  async updateNews(id: string, dto: UpdateNewsDto, userId?: string) {
    const existing = await this.prisma.news.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('News article not found');
    }

    const updated = await this.prisma.news.update({
      where: { id },
      data: {
        ...(dto.titleAm !== undefined && { titleAm: dto.titleAm.trim() }),
        ...(dto.titleEn !== undefined && { titleEn: dto.titleEn.trim() }),
        ...(dto.summaryAm !== undefined && { summaryAm: dto.summaryAm }),
        ...(dto.summaryEn !== undefined && { summaryEn: dto.summaryEn }),
        ...(dto.contentAm !== undefined && { contentAm: sanitizeHtml(dto.contentAm) }),
        ...(dto.contentEn !== undefined && { contentEn: sanitizeHtml(dto.contentEn) }),
        ...(dto.coverImage !== undefined && { coverImage: dto.coverImage }),
        ...(dto.tags !== undefined && { tags: dto.tags }),
        ...(dto.isFeatured !== undefined && { isFeatured: dto.isFeatured }),
        ...(dto.status !== undefined && {
          status: dto.status,
          publishedAt:
            dto.status === ContentStatus.PUBLISHED && !existing.publishedAt
              ? new Date()
              : existing.publishedAt,
        }),
      },
    });

    await this.auditService.log({
      userId: userId ?? null,
      action: 'CMS_NEWS_UPDATED',
      resource: 'news',
      resourceId: id,
      oldValues: { status: existing.status },
      newValues: { status: updated.status },
    });

    return updated;
  }

  // Banners
  async getBanners() {
    return this.prisma.banner.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: 'asc' },
    });
  }

  async createBanner(dto: CreateBannerDto, userId?: string) {
    const created = await this.prisma.banner.create({
      data: {
        titleAm: dto.titleAm.trim(),
        titleEn: dto.titleEn.trim(),
        subtitleAm: dto.subtitleAm ?? null,
        subtitleEn: dto.subtitleEn ?? null,
        imageUrl: dto.imageUrl,
        linkUrl: dto.linkUrl ?? null,
        displayOrder: dto.displayOrder ?? 0,
        isActive: dto.isActive ?? true,
        startDate: dto.startDate ? new Date(dto.startDate) : null,
        endDate: dto.endDate ? new Date(dto.endDate) : null,
      },
    });

    await this.auditService.log({
      userId: userId ?? null,
      action: 'CMS_BANNER_CREATED',
      resource: 'banner',
      resourceId: created.id,
      newValues: { titleEn: created.titleEn, isActive: created.isActive },
    });

    return created;
  }

  async updateBanner(id: string, dto: UpdateBannerDto, userId?: string) {
    const existing = await this.prisma.banner.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Banner not found');
    }

    const updated = await this.prisma.banner.update({
      where: { id },
      data: {
        ...(dto.titleAm !== undefined && { titleAm: dto.titleAm.trim() }),
        ...(dto.titleEn !== undefined && { titleEn: dto.titleEn.trim() }),
        ...(dto.subtitleAm !== undefined && { subtitleAm: dto.subtitleAm }),
        ...(dto.subtitleEn !== undefined && { subtitleEn: dto.subtitleEn }),
        ...(dto.imageUrl !== undefined && { imageUrl: dto.imageUrl }),
        ...(dto.linkUrl !== undefined && { linkUrl: dto.linkUrl }),
        ...(dto.displayOrder !== undefined && { displayOrder: dto.displayOrder }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        ...(dto.startDate !== undefined && { startDate: new Date(dto.startDate) }),
        ...(dto.endDate !== undefined && { endDate: new Date(dto.endDate) }),
      },
    });

    await this.auditService.log({
      userId: userId ?? null,
      action: 'CMS_BANNER_UPDATED',
      resource: 'banner',
      resourceId: id,
    });

    return updated;
  }

  async deleteBanner(id: string, userId?: string) {
    const existing = await this.prisma.banner.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Banner not found');
    }

    const deleted = await this.prisma.banner.delete({ where: { id } });

    await this.auditService.log({
      userId: userId ?? null,
      action: 'CMS_BANNER_DELETED',
      resource: 'banner',
      resourceId: id,
    });

    return deleted;
  }

  // FAQs
  async getFaqs() {
    return this.prisma.faq.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: 'asc' },
    });
  }

  async createFaq(dto: CreateFaqDto, userId?: string) {
    const created = await this.prisma.faq.create({
      data: {
        questionAm: dto.questionAm.trim(),
        questionEn: dto.questionEn.trim(),
        answerAm: sanitizeHtml(dto.answerAm),
        answerEn: sanitizeHtml(dto.answerEn),
        categoryId: dto.categoryId ?? null,
        displayOrder: dto.displayOrder ?? 0,
        isActive: dto.isActive ?? true,
      },
    });

    await this.auditService.log({
      userId: userId ?? null,
      action: 'CMS_FAQ_CREATED',
      resource: 'faq',
      resourceId: created.id,
    });

    return created;
  }

  // Announcements
  async getAnnouncements(query: GetAnnouncementsQueryDto) {
    const now = new Date();
    const limit = query.limit ?? 10;
    return this.prisma.announcement.findMany({
      where: {
        status: ContentStatus.PUBLISHED,
        OR: [{ expiresAt: null }, { expiresAt: { gte: now } }],
      },
      orderBy: [{ isUrgent: 'desc' }, { publishedAt: 'desc' }],
      take: limit,
    });
  }

  async createAnnouncement(dto: CreateAnnouncementDto, createdById: string) {
    const status = dto.status ?? ContentStatus.DRAFT;
    const created = await this.prisma.announcement.create({
      data: {
        titleAm: dto.titleAm.trim(),
        titleEn: dto.titleEn.trim(),
        contentAm: dto.contentAm !== undefined ? sanitizeHtml(dto.contentAm) : null,
        contentEn: dto.contentEn !== undefined ? sanitizeHtml(dto.contentEn) : null,
        isUrgent: dto.isUrgent ?? false,
        status,
        publishedAt: status === ContentStatus.PUBLISHED ? new Date() : null,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
        createdById,
      },
    });

    await this.auditService.log({
      userId: createdById,
      action: 'CMS_ANNOUNCEMENT_CREATED',
      resource: 'announcement',
      resourceId: created.id,
      newValues: { status: created.status },
    });

    return created;
  }

  // Pages
  async getPage(slug: string) {
    const page = await this.prisma.page.findFirst({
      where: { slug, status: ContentStatus.PUBLISHED },
    });
    if (!page) {
      throw new NotFoundException('Page not found');
    }
    return page;
  }

  async getPages() {
    return this.prisma.page.findMany({ orderBy: { updatedAt: 'desc' } });
  }

  async createPage(dto: CreatePageDto, createdById: string) {
    const slug = this.normalizePageSlug(dto.slug);
    this.validatePage(dto);
    const status = dto.status ?? ContentStatus.DRAFT;
    const created = await this.prisma.page.create({
      data: {
        slug,
        titleAm: dto.titleAm.trim(),
        titleEn: dto.titleEn.trim(),
        contentAm: dto.contentAm !== undefined ? sanitizeHtml(dto.contentAm) : null,
        contentEn: dto.contentEn !== undefined ? sanitizeHtml(dto.contentEn) : null,
        metaTitle: dto.metaTitle ?? null,
        metaDesc: dto.metaDesc ?? null,
        status,
        publishedAt: status === ContentStatus.PUBLISHED ? new Date() : null,
        createdById,
      },
    });

    await this.auditService.log({
      userId: createdById,
      action: 'CMS_PAGE_CREATED',
      resource: 'page',
      resourceId: created.id,
      newValues: { slug: created.slug, status: created.status },
    });

    return created;
  }

  async updatePage(id: string, dto: UpdatePageDto, updatedById: string) {
    const existing = await this.prisma.page.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Page not found');
    }
    if (dto.slug !== undefined) this.normalizePageSlug(dto.slug);
    this.validatePage(dto, true);
    const status = dto.status;

    const updated = await this.prisma.page.update({
      where: { id },
      data: {
        ...(dto.slug !== undefined && { slug: this.normalizePageSlug(dto.slug) }),
        ...(dto.titleAm !== undefined && { titleAm: dto.titleAm.trim() }),
        ...(dto.titleEn !== undefined && { titleEn: dto.titleEn.trim() }),
        ...(dto.contentAm !== undefined && { contentAm: sanitizeHtml(dto.contentAm) }),
        ...(dto.contentEn !== undefined && { contentEn: sanitizeHtml(dto.contentEn) }),
        ...(dto.metaTitle !== undefined && { metaTitle: dto.metaTitle || null }),
        ...(dto.metaDesc !== undefined && { metaDesc: dto.metaDesc || null }),
        ...(status !== undefined && {
          status,
          publishedAt: status === ContentStatus.PUBLISHED ? new Date() : null,
        }),
        updatedById,
      },
    });

    await this.auditService.log({
      userId: updatedById,
      action: 'CMS_PAGE_UPDATED',
      resource: 'page',
      resourceId: id,
      oldValues: { status: existing.status },
      newValues: { status: updated.status },
    });

    return updated;
  }

  async getNewsComments(slug: string) {
    const news = await this.prisma.news.findFirst({
      where: { slug, status: ContentStatus.PUBLISHED },
      select: { id: true },
    });
    if (!news) throw new NotFoundException('News article not found');

    const comments = await this.prisma.newsComment.findMany({
      where: { newsId: news.id, status: ContentStatus.PUBLISHED },
      select: {
        id: true,
        content: true,
        createdAt: true,
        user: { select: { firstName: true, lastName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return comments.map(({ user, ...comment }) => ({
      ...comment,
      author: user.lastName ? `${user.firstName} ${user.lastName.charAt(0)}.` : user.firstName,
    }));
  }

  async createNewsComment(slug: string, userId: string, content: string) {
    const normalizedContent = content?.trim();
    if (!normalizedContent || normalizedContent.length > 3000) {
      throw new BadRequestException('Comment must contain 1 to 3000 characters');
    }

    const news = await this.prisma.news.findFirst({
      where: { slug, status: ContentStatus.PUBLISHED },
      select: { id: true },
    });
    if (!news) throw new NotFoundException('News article not found');

    return this.prisma.newsComment.create({
      data: { newsId: news.id, userId, content: normalizedContent },
      select: { id: true, status: true, createdAt: true },
    });
  }

  async getAdminComments(query: GetAdminCommentsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const where: Prisma.NewsCommentWhereInput = {};
    if (query.status) where.status = query.status;

    return this.prisma.newsComment.findMany({
      where,
      include: {
        news: { select: { slug: true, titleAm: true, titleEn: true } },
        user: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    });
  }

  async updateNewsCommentStatus(id: string, status: ContentStatus, userId?: string) {
    const commentStatuses: ContentStatus[] = [
      ContentStatus.PUBLISHED,
      ContentStatus.REVIEW,
      ContentStatus.ARCHIVED,
    ];
    if (!commentStatuses.includes(status)) {
      throw new BadRequestException('Comment status must be PUBLISHED, REVIEW, or ARCHIVED');
    }

    const existing = await this.prisma.newsComment.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Comment not found');
    }

    const updated = await this.prisma.newsComment.update({
      where: { id },
      data: { status },
    });

    await this.auditService.log({
      userId: userId ?? null,
      action: 'CMS_COMMENT_STATUS_UPDATED',
      resource: 'news_comment',
      resourceId: id,
      oldValues: { status: existing.status },
      newValues: { status: updated.status },
    });

    return updated;
  }

  private normalizePageSlug(value: unknown) {
    if (typeof value !== 'string') throw new BadRequestException('Page slug is required');
    const slug = value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (!slug) throw new BadRequestException('Page slug must contain letters or numbers');
    return slug;
  }

  private validatePage(dto: { titleAm?: string; titleEn?: string }, partial = false) {
    if (!partial || dto.titleAm !== undefined) {
      if (typeof dto.titleAm !== 'string' || !dto.titleAm.trim()) {
        throw new BadRequestException('Amharic page title is required');
      }
    }
    if (!partial || dto.titleEn !== undefined) {
      if (typeof dto.titleEn !== 'string' || !dto.titleEn.trim()) {
        throw new BadRequestException('English page title is required');
      }
    }
  }

  // Public stats
  async getPublicStats() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [institutions, services, todayTickets, totalCompleted] = await this.prisma.$transaction([
      this.prisma.institution.count({ where: { status: 'ACTIVE', deletedAt: null } }),
      this.prisma.service.count({ where: { status: 'ACTIVE', deletedAt: null } }),
      this.prisma.queueTicket.count({ where: { createdAt: { gte: today } } }),
      this.prisma.queueTicket.count({ where: { status: 'COMPLETED' } }),
    ]);

    return { institutions, services, todayTickets, totalCompleted };
  }

  async createInquiry(dto: CreateContactInquiryDto) {
    const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const referenceNumber = `INQ-${Date.now()}-${suffix}`;
    const created = await this.prisma.contactInquiry.create({
      data: {
        referenceNumber,
        name: dto.name.trim(),
        contact: dto.contact.trim(),
        subject: dto.subject.trim(),
        message: dto.message.trim(),
        status: 'NEW',
      },
    });

    await this.auditService.log({
      userId: null,
      action: 'CONTACT_INQUIRY_SUBMITTED',
      resource: 'contact_inquiry',
      resourceId: created.id,
      newValues: { subject: created.subject, status: created.status },
    });

    return {
      id: created.id,
      referenceNumber: created.referenceNumber,
      status: created.status,
      createdAt: created.createdAt,
    };
  }

  async getInquiries() {
    return this.prisma.contactInquiry.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async updateInquiryStatus(
    id: string,
    dto: UpdateContactInquiryStatusDto,
    userId: string,
  ) {
    const existing = await this.prisma.contactInquiry.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Inquiry not found');
    }

    const updated = await this.prisma.contactInquiry.update({
      where: { id },
      data: {
        status: dto.status,
        ...(dto.notes !== undefined && { notes: dto.notes.trim() || null }),
      },
    });

    await this.auditService.log({
      userId,
      action: 'CONTACT_INQUIRY_UPDATED',
      resource: 'contact_inquiry',
      resourceId: id,
      oldValues: { status: existing.status },
      newValues: { status: updated.status },
    });

    return updated;
  }
}
