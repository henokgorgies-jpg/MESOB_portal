import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { FALLBACK_NEWS, FALLBACK_STATS } from '../../prisma/fallback-data';

@Injectable()
export class CmsService {
  constructor(private prisma: PrismaService) {}

  // News
  async getNews(query: any) {
    const page = query.page || 1;
    const limit = query.limit || 12;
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

  async getNewsItem(slug: string) {
    try {
      const item = await this.prisma.news.findUnique({ where: { slug } });
      if (item) {
        await this.prisma.news.update({ where: { slug }, data: { viewCount: { increment: 1 } } });
        return item;
      }
    } catch {
      // Fallback
    }
    return FALLBACK_NEWS.find((n) => n.slug === slug) || null;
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
        take: query.limit || 10,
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
    try {
      return await this.prisma.page.findUnique({ where: { slug } });
    } catch {
      return null;
    }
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
