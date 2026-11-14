import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { FALLBACK_SERVICES, FALLBACK_CATEGORIES } from '../../prisma/fallback-data';

@Injectable()
export class ServicesService {
  constructor(private prisma: PrismaService) {}

  async findAll(query: any) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(500, Math.max(1, Number(query.limit) || 20));
    const skip = (page - 1) * limit;

    try {
      const where: any = { deletedAt: null };
      if (query.search) {
        where.OR = [
          { nameAm: { contains: query.search, mode: 'insensitive' } },
          { nameEn: { contains: query.search, mode: 'insensitive' } },
          { code: { contains: query.search, mode: 'insensitive' } },
        ];
      }
      if (query.categoryId) where.categoryId = query.categoryId;
      if (query.institutionId) where.institutionId = query.institutionId;
      if (query.status) where.status = query.status;
      else where.status = 'ACTIVE';
      if (query.isOnlineAvailable !== undefined)
        where.isOnlineAvailable = query.isOnlineAvailable === 'true';

      const [total, services] = await this.prisma.$transaction([
        this.prisma.service.count({ where }),
        this.prisma.service.findMany({
          where,
          include: {
            category: true,
            institution: { select: { id: true, nameAm: true, nameEn: true, slug: true, logoUrl: true } },
            requirements: { orderBy: { displayOrder: 'asc' } },
          },
          orderBy: [{ displayOrder: 'asc' }, { nameEn: 'asc' }],
          skip,
          take: limit,
        }),
      ]);

      return { data: services, total, page, limit, totalPages: Math.ceil(total / limit) };
    } catch {
      return {
        data: FALLBACK_SERVICES.slice(0, limit),
        total: FALLBACK_SERVICES.length,
        page,
        limit,
        totalPages: 1,
      };
    }
  }

  async findBySlug(slug: string) {
    try {
      const service = await this.prisma.service.findUnique({
        where: { slug },
        include: {
          category: true,
          institution: true,
          requirements: { orderBy: { displayOrder: 'asc' } },
          formDefinitions: { orderBy: { displayOrder: 'asc' } },
        },
      });
      if (service) return service;
    } catch {
      // Fallback
    }

    const fallback = FALLBACK_SERVICES.find((s) => s.slug === slug);
    if (!fallback) throw new NotFoundException('Service not found');
    return { ...fallback, formDefinitions: [] };
  }

  async getCategories() {
    try {
      const categories = await this.prisma.serviceCategory.findMany({
        where: { isActive: true, parentId: null },
        include: {
          children: { where: { isActive: true } },
          _count: { select: { services: true } },
        },
        orderBy: { displayOrder: 'asc' },
      });
      if (categories && categories.length > 0) return categories;
    } catch {
      // Fallback
    }
    return FALLBACK_CATEGORIES;
  }

  async create(dto: any) {
    const code = `SVC-${Date.now()}`;
    const slug = dto.nameEn.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    return this.prisma.service.create({ data: { ...dto, code, slug } });
  }

  async update(id: string, dto: any) {
    return this.prisma.service.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    return this.prisma.service.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
