import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { FALLBACK_INSTITUTIONS } from '../../prisma/fallback-data';

@Injectable()
export class InstitutionsService {
  constructor(private prisma: PrismaService) {}

  async findAll(query: { search?: string; status?: string; page?: number; limit?: number }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(500, Math.max(1, Number(query.limit) || 20));
    const skip = (page - 1) * limit;

    try {
      const where: any = { deletedAt: null };
      if (query.search) {
        where.OR = [
          { nameAm: { contains: query.search, mode: 'insensitive' } },
          { nameEn: { contains: query.search, mode: 'insensitive' } },
          { acronym: { contains: query.search, mode: 'insensitive' } },
        ];
      }
      if (query.status) where.status = query.status;

      const [total, institutions] = await this.prisma.$transaction([
        this.prisma.institution.count({ where }),
        this.prisma.institution.findMany({
          where,
          include: {
            _count: { select: { services: true, serviceCounters: true } },
          },
          orderBy: [{ displayOrder: 'asc' }, { nameEn: 'asc' }],
          skip,
          take: limit,
        }),
      ]);

      return { data: institutions, total, page, limit, totalPages: Math.ceil(total / limit) };
    } catch {
      return {
        data: FALLBACK_INSTITUTIONS.slice(0, limit),
        total: FALLBACK_INSTITUTIONS.length,
        page,
        limit,
        totalPages: 1,
      };
    }
  }

  async findBySlug(slug: string) {
    try {
      const institution = await this.prisma.institution.findUnique({
        where: { slug },
        include: {
          services: {
            where: { deletedAt: null, status: 'ACTIVE' },
            include: { category: true },
            orderBy: { displayOrder: 'asc' },
          },
          serviceCounters: {
            where: { isActive: true },
            orderBy: { number: 'asc' },
          },
        },
      });
      if (institution) return institution;
    } catch {
      // Fallback
    }

    const fallback = FALLBACK_INSTITUTIONS.find((i) => i.slug === slug);
    if (!fallback) throw new NotFoundException('Institution not found');
    return { ...fallback, services: [], serviceCounters: [] };
  }

  async create(dto: any) {
    return this.prisma.institution.create({ data: dto });
  }

  async update(id: string, dto: any) {
    return this.prisma.institution.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    return this.prisma.institution.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async getStats(id: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const [totalApplications, todayTickets, complaints] = await this.prisma.$transaction([
      this.prisma.application.count({
        where: { service: { institutionId: id } },
      }),
      this.prisma.queueTicket.count({
        where: {
          service: { institutionId: id },
          createdAt: { gte: today },
        },
      }),
      this.prisma.complaint.count({ where: { institutionId: id } }),
    ]);
    return { totalApplications, todayTickets, complaints };
  }
}
