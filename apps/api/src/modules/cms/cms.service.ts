import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ContentStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { FALLBACK_NEWS, FALLBACK_STATS } from '../../prisma/fallback-data';

@Injectable()
export class CmsService {
  constructor(private prisma: PrismaService) {}

  // News
  async getNews(query: any) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(500, Math.max(1, Number(query.limit) || 12));
    const skip = (page - 1) * limit;

    try {
      const where: any = { status: 'PUBLISHED' };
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
    } catch {
      return {
        data: FALLBACK_NEWS.slice(0, limit),
        total: FALLBACK_NEWS.length,
        page,
        limit,
        totalPages: 1,
      };
    }
  }

  async getAdminNews(query: any) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const where: any = {};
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
    try {
      const item = await this.prisma.news.findFirst({
        where: { slug, status: ContentStatus.PUBLISHED },
      });
      if (item) {
        await this.prisma.news.update({ where: { id: item.id }, data: { viewCount: { increment: 1 } } });
        return item;
      }
    } catch {
      // Fallback
    }
    return FALLBACK_NEWS.find((n) => n.slug === slug && n.status === ContentStatus.PUBLISHED) || null;
  }

  async createNews(dto: any, createdById: string) {
    const slug = dto.titleEn.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') + '-' + Date.now();
    return this.prisma.news.create({ data: { ...dto, slug, createdById } });
  }

  async updateNews(id: string, dto: any) {
    return this.prisma.news.update({ where: { id }, data: dto });
  }

  // Banners
  async getBanners() {
    try {
      return await this.prisma.banner.findMany({
        where: { isActive: true },
        orderBy: { displayOrder: 'asc' },
      });
    } catch {
      return [];
    }
  }

  async createBanner(dto: any) {
    return this.prisma.banner.create({ data: dto });
  }

  async updateBanner(id: string, dto: any) {
    return this.prisma.banner.update({ where: { id }, data: dto });
  }

  async deleteBanner(id: string) {
    return this.prisma.banner.delete({ where: { id } });
  }

  // FAQs
  async getFaqs() {
    try {
      return await this.prisma.faq.findMany({
        where: { isActive: true },
        orderBy: { displayOrder: 'asc' },
      });
    } catch {
      return [];
    }
  }

  async createFaq(dto: any) {
    return this.prisma.faq.create({ data: dto });
  }

  // Announcements
  async getAnnouncements(query: any) {
    try {
      const now = new Date();
      return await this.prisma.announcement.findMany({
        where: {
          status: 'PUBLISHED',
          OR: [{ expiresAt: null }, { expiresAt: { gte: now } }],
        },
        orderBy: [{ isUrgent: 'desc' }, { publishedAt: 'desc' }],
        take: Math.min(100, Math.max(1, Number(query.limit) || 10)),
      });
    } catch {
      return [];
    }
  }

  async createAnnouncement(dto: any, createdById: string) {
    return this.prisma.announcement.create({ data: { ...dto, createdById } });
  }

  // Pages
  async getPage(slug: string) {
    return this.prisma.page.findFirst({ where: { slug, status: 'PUBLISHED' } });
  }

  async getPages() {
    return this.prisma.page.findMany({ orderBy: { updatedAt: 'desc' } });
  }

  async createPage(dto: any, createdById: string) {
    const slug = this.normalizePageSlug(dto.slug);
    this.validatePage(dto);
    const status = this.parseContentStatus(dto.status);
    return this.prisma.page.create({
      data: {
        slug,
        titleAm: dto.titleAm.trim(),
        titleEn: dto.titleEn.trim(),
        contentAm: dto.contentAm || null,
        contentEn: dto.contentEn || null,
        metaTitle: dto.metaTitle || null,
        metaDesc: dto.metaDesc || null,
        status,
        publishedAt: status === ContentStatus.PUBLISHED ? new Date() : null,
        createdById,
      },
    });
  }

  async updatePage(id: string, dto: any, updatedById: string) {
    if (dto.slug !== undefined) this.normalizePageSlug(dto.slug);
    this.validatePage(dto, true);
    const status = dto.status === undefined ? undefined : this.parseContentStatus(dto.status);
    return this.prisma.page.update({
      where: { id },
      data: {
        ...(dto.slug !== undefined && { slug: this.normalizePageSlug(dto.slug) }),
        ...(dto.titleAm !== undefined && { titleAm: dto.titleAm.trim() }),
        ...(dto.titleEn !== undefined && { titleEn: dto.titleEn.trim() }),
        ...(dto.contentAm !== undefined && { contentAm: dto.contentAm || null }),
        ...(dto.contentEn !== undefined && { contentEn: dto.contentEn || null }),
        ...(dto.metaTitle !== undefined && { metaTitle: dto.metaTitle || null }),
        ...(dto.metaDesc !== undefined && { metaDesc: dto.metaDesc || null }),
        ...(status !== undefined && {
          status,
          publishedAt: status === ContentStatus.PUBLISHED ? new Date() : null,
        }),
        updatedById,
      },
    });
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

  async getAdminComments(query: any) {
    const where: any = {};
    if (query.status) where.status = this.parseContentStatus(query.status);
    return this.prisma.newsComment.findMany({
      where,
      include: {
        news: { select: { slug: true, titleAm: true, titleEn: true } },
        user: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateNewsCommentStatus(id: string, status: string) {
    const parsedStatus = this.parseContentStatus(status);
    const commentStatuses: ContentStatus[] = [
      ContentStatus.PUBLISHED,
      ContentStatus.REVIEW,
      ContentStatus.ARCHIVED,
    ];
    if (!commentStatuses.includes(parsedStatus)) {
      throw new BadRequestException('Comment status must be PUBLISHED, REVIEW, or ARCHIVED');
    }
    return this.prisma.newsComment.update({
      where: { id },
      data: { status: parsedStatus },
    });
  }

  private normalizePageSlug(value: unknown) {
    if (typeof value !== 'string') throw new BadRequestException('Page slug is required');
    const slug = value.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
    if (!slug) throw new BadRequestException('Page slug must contain letters or numbers');
    return slug;
  }

  private validatePage(dto: any, partial = false) {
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

  private parseContentStatus(value: unknown): ContentStatus {
    if (typeof value === 'string' && Object.values(ContentStatus).includes(value as ContentStatus)) {
      return value as ContentStatus;
    }
    if (value === undefined) return ContentStatus.DRAFT;
    throw new BadRequestException('Invalid content status');
  }

  // Public stats
  async getPublicStats() {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const [institutions, services, todayTickets, totalCompleted] = await this.prisma.$transaction([
        this.prisma.institution.count({ where: { status: 'ACTIVE', deletedAt: null } }),
        this.prisma.service.count({ where: { status: 'ACTIVE', deletedAt: null } }),
        this.prisma.queueTicket.count({ where: { createdAt: { gte: today } } }),
        this.prisma.queueTicket.count({ where: { status: 'COMPLETED' } }),
      ]);

      return { institutions, services, todayTickets, totalCompleted };
    } catch {
      return FALLBACK_STATS;
    }
  }
}
