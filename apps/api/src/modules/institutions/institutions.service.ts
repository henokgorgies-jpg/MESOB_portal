import { Injectable, NotFoundException } from '@nestjs/common';
import { InstitutionStatus, Prisma } from '@prisma/client';
import { AuditService } from '../../common/services/audit.service';
import { PrismaService } from '../../prisma/prisma.service';
import {
  assertInstitutionAccess,
  AuthenticatedUserContext,
  getAllowedInstitutionIds,
} from '../shared/utils/tenant-scope.util';
import {
  CreateInstitutionDto,
  InstitutionsQueryDto,
  UpdateInstitutionDto,
} from './dto/institutions.dto';

@Injectable()
export class InstitutionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async findAll(query: InstitutionsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.InstitutionWhereInput = {
      deletedAt: null,
      status: InstitutionStatus.ACTIVE,
    };
    if (query.search) {
      where.OR = [
        { nameAm: { contains: query.search, mode: 'insensitive' } },
        { nameEn: { contains: query.search, mode: 'insensitive' } },
        { acronym: { contains: query.search, mode: 'insensitive' } },
      ];
    }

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

    return {
      data: institutions,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findAllAdmin(query: InstitutionsQueryDto, user: AuthenticatedUserContext) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.InstitutionWhereInput = { deletedAt: null };
    if (query.status) {
      where.status = query.status;
    }
    const allowedInstitutionIds = getAllowedInstitutionIds(user);
    if (allowedInstitutionIds !== null) {
      where.id = { in: allowedInstitutionIds };
    }
    if (query.search) {
      where.OR = [
        { nameAm: { contains: query.search, mode: 'insensitive' } },
        { nameEn: { contains: query.search, mode: 'insensitive' } },
        { acronym: { contains: query.search, mode: 'insensitive' } },
      ];
    }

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

    return {
      data: institutions,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findBySlug(slug: string) {
    const institution = await this.prisma.institution.findFirst({
      where: {
        slug,
        status: InstitutionStatus.ACTIVE,
        deletedAt: null,
      },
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
    if (!institution) {
      throw new NotFoundException('Institution not found');
    }
    return institution;
  }

  async create(dto: CreateInstitutionDto, user: AuthenticatedUserContext) {
    const created = await this.prisma.institution.create({
      data: {
        slug: dto.slug.trim(),
        nameAm: dto.nameAm.trim(),
        nameEn: dto.nameEn.trim(),
        acronym: dto.acronym ?? null,
        description: dto.description ?? null,
        logoUrl: dto.logoUrl ?? null,
        coverImageUrl: dto.coverImageUrl ?? null,
        phone: dto.phone ?? null,
        email: dto.email ?? null,
        website: dto.website ?? null,
        address: dto.address ?? null,
        workingHours:
          dto.workingHours !== undefined
            ? (dto.workingHours as Prisma.InputJsonValue)
            : undefined,
      },
    });

    await this.auditService.log({
      userId: user.id,
      action: 'INSTITUTION_CREATED',
      resource: 'institution',
      resourceId: created.id,
      newValues: { slug: created.slug, nameEn: created.nameEn },
    });

    return created;
  }

  async update(
    id: string,
    dto: UpdateInstitutionDto,
    user: AuthenticatedUserContext,
  ) {
    assertInstitutionAccess(
      user,
      id,
      'Cannot modify an institution outside your assigned scope',
    );

    const existing = await this.prisma.institution.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException('Institution not found');
    }

    const updated = await this.prisma.institution.update({
      where: { id },
      data: {
        ...(dto.slug !== undefined && { slug: dto.slug.trim() }),
        ...(dto.nameAm !== undefined && { nameAm: dto.nameAm.trim() }),
        ...(dto.nameEn !== undefined && { nameEn: dto.nameEn.trim() }),
        ...(dto.acronym !== undefined && { acronym: dto.acronym }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.logoUrl !== undefined && { logoUrl: dto.logoUrl }),
        ...(dto.coverImageUrl !== undefined && { coverImageUrl: dto.coverImageUrl }),
        ...(dto.phone !== undefined && { phone: dto.phone }),
        ...(dto.email !== undefined && { email: dto.email }),
        ...(dto.website !== undefined && { website: dto.website }),
        ...(dto.address !== undefined && { address: dto.address }),
        ...(dto.workingHours !== undefined && {
          workingHours: dto.workingHours as Prisma.InputJsonValue,
        }),
        ...(dto.status !== undefined && { status: dto.status }),
      },
    });

    await this.auditService.log({
      userId: user.id,
      action: 'INSTITUTION_UPDATED',
      resource: 'institution',
      resourceId: id,
    });

    return updated;
  }

  async remove(id: string, user: AuthenticatedUserContext) {
    const existing = await this.prisma.institution.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException('Institution not found');
    }

    const deleted = await this.prisma.institution.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        status: InstitutionStatus.INACTIVE,
      },
    });

    await this.auditService.log({
      userId: user.id,
      action: 'INSTITUTION_DELETED',
      resource: 'institution',
      resourceId: id,
    });

    return deleted;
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
