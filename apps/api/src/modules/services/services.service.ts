import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, ServiceStatus } from '@prisma/client';
import * as crypto from 'node:crypto';
import { AuditService } from '../../common/services/audit.service';
import { sanitizeHtml } from '../../common/utils/html-sanitizer';
import { PrismaService } from '../../prisma/prisma.service';
import {
  assertInstitutionAccess,
  AuthenticatedUserContext,
  getAllowedInstitutionIds,
} from '../shared/utils/tenant-scope.util';
import { CreateServiceDto, ServicesQueryDto, UpdateServiceDto } from './dto/services.dto';

@Injectable()
export class ServicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async findAll(query: ServicesQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.ServiceWhereInput = {
      deletedAt: null,
      status: ServiceStatus.ACTIVE,
    };
    if (query.search) {
      where.OR = [
        { nameAm: { contains: query.search, mode: 'insensitive' } },
        { nameEn: { contains: query.search, mode: 'insensitive' } },
        { code: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    if (query.categoryId) where.categoryId = query.categoryId;
    if (query.institutionId) where.institutionId = query.institutionId;
    if (query.isOnlineAvailable !== undefined) {
      where.isOnlineAvailable = query.isOnlineAvailable === 'true';
    }

    const [total, services] = await this.prisma.$transaction([
      this.prisma.service.count({ where }),
      this.prisma.service.findMany({
        where,
        include: {
          category: true,
          institution: {
            select: { id: true, nameAm: true, nameEn: true, slug: true, logoUrl: true },
          },
          requirements: { orderBy: { displayOrder: 'asc' } },
        },
        orderBy: [{ displayOrder: 'asc' }, { nameEn: 'asc' }],
        skip,
        take: limit,
      }),
    ]);

    return {
      data: services,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findAllAdmin(query: ServicesQueryDto, user: AuthenticatedUserContext) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 50;
    const skip = (page - 1) * limit;

    const where: Prisma.ServiceWhereInput = { deletedAt: null };
    if (query.status) where.status = query.status;
    if (query.search) {
      where.OR = [
        { nameAm: { contains: query.search, mode: 'insensitive' } },
        { nameEn: { contains: query.search, mode: 'insensitive' } },
        { code: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    if (query.categoryId) where.categoryId = query.categoryId;
    if (query.isOnlineAvailable !== undefined) {
      where.isOnlineAvailable = query.isOnlineAvailable === 'true';
    }

    const allowedInstitutionIds = getAllowedInstitutionIds(user);
    if (allowedInstitutionIds !== null) {
      where.institutionId = { in: allowedInstitutionIds };
    } else if (query.institutionId) {
      where.institutionId = query.institutionId;
    }

    const [total, services] = await this.prisma.$transaction([
      this.prisma.service.count({ where }),
      this.prisma.service.findMany({
        where,
        include: {
          category: true,
          institution: {
            select: { id: true, nameAm: true, nameEn: true, slug: true, logoUrl: true },
          },
          requirements: { orderBy: { displayOrder: 'asc' } },
        },
        orderBy: [{ displayOrder: 'asc' }, { nameEn: 'asc' }],
        skip,
        take: limit,
      }),
    ]);

    return {
      data: services,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findBySlug(slug: string) {
    const service = await this.prisma.service.findFirst({
      where: {
        slug,
        status: ServiceStatus.ACTIVE,
        deletedAt: null,
      },
      include: {
        category: true,
        institution: true,
        requirements: { orderBy: { displayOrder: 'asc' } },
        formDefinitions: { orderBy: { displayOrder: 'asc' } },
      },
    });
    if (!service) {
      throw new NotFoundException('Service not found');
    }
    return service;
  }

  async getCategories() {
    return this.prisma.serviceCategory.findMany({
      where: { isActive: true, parentId: null },
      include: {
        children: { where: { isActive: true } },
        _count: { select: { services: true } },
      },
      orderBy: { displayOrder: 'asc' },
    });
  }

  async create(dto: CreateServiceDto, user: AuthenticatedUserContext) {
    assertInstitutionAccess(
      user,
      dto.institutionId,
      'Cannot create service for another institution',
    );

    const institution = await this.prisma.institution.findFirst({
      where: { id: dto.institutionId, deletedAt: null },
      select: { id: true },
    });
    if (!institution) {
      throw new NotFoundException('Institution not found');
    }

    const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
    const code = `SVC-${Date.now()}-${rand}`;
    const baseSlug =
      dto.nameEn
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '') || 'service';
    const slug = `${baseSlug}-${rand.toLowerCase()}`;

    const created = await this.prisma.service.create({
      data: {
        code,
        slug,
        nameAm: dto.nameAm.trim(),
        nameEn: dto.nameEn.trim(),
        institutionId: dto.institutionId,
        categoryId: dto.categoryId ?? null,
        descriptionAm: dto.descriptionAm !== undefined ? sanitizeHtml(dto.descriptionAm) : null,
        descriptionEn: dto.descriptionEn !== undefined ? sanitizeHtml(dto.descriptionEn) : null,
        eligibility: dto.eligibility !== undefined ? sanitizeHtml(dto.eligibility) : null,
        fees: dto.fees,
        feeDescription: dto.feeDescription ?? null,
        feeDescriptionAm: dto.feeDescriptionAm ?? null,
        processingDays: dto.processingDays ?? null,
        processingTimeAm: dto.processingTimeAm ?? null,
        processingTimeEn: dto.processingTimeEn ?? null,
        legalBasis: dto.legalBasis !== undefined ? sanitizeHtml(dto.legalBasis) : null,
        deliveryMode: dto.deliveryMode,
        requiresAppointment: dto.requiresAppointment ?? false,
        isOnlineAvailable: dto.isOnlineAvailable ?? false,
      },
    });

    await this.auditService.log({
      userId: user.id,
      action: 'SERVICE_CREATED',
      resource: 'service',
      resourceId: created.id,
      newValues: { code: created.code, institutionId: created.institutionId },
    });

    return created;
  }

  async update(
    id: string,
    dto: UpdateServiceDto,
    user: AuthenticatedUserContext,
  ) {
    const existing = await this.prisma.service.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException('Service not found');
    }

    assertInstitutionAccess(
      user,
      existing.institutionId,
      'Cannot modify service belonging to another institution',
    );

    const updated = await this.prisma.service.update({
      where: { id },
      data: {
        ...(dto.nameAm !== undefined && { nameAm: dto.nameAm.trim() }),
        ...(dto.nameEn !== undefined && { nameEn: dto.nameEn.trim() }),
        ...(dto.categoryId !== undefined && { categoryId: dto.categoryId }),
        ...(dto.descriptionAm !== undefined && {
          descriptionAm: sanitizeHtml(dto.descriptionAm),
        }),
        ...(dto.descriptionEn !== undefined && {
          descriptionEn: sanitizeHtml(dto.descriptionEn),
        }),
        ...(dto.eligibility !== undefined && {
          eligibility: sanitizeHtml(dto.eligibility),
        }),
        ...(dto.fees !== undefined && { fees: dto.fees }),
        ...(dto.feeDescription !== undefined && { feeDescription: dto.feeDescription }),
        ...(dto.feeDescriptionAm !== undefined && {
          feeDescriptionAm: dto.feeDescriptionAm,
        }),
        ...(dto.processingDays !== undefined && { processingDays: dto.processingDays }),
        ...(dto.processingTimeAm !== undefined && {
          processingTimeAm: dto.processingTimeAm,
        }),
        ...(dto.processingTimeEn !== undefined && {
          processingTimeEn: dto.processingTimeEn,
        }),
        ...(dto.legalBasis !== undefined && { legalBasis: sanitizeHtml(dto.legalBasis) }),
        ...(dto.deliveryMode !== undefined && { deliveryMode: dto.deliveryMode }),
        ...(dto.requiresAppointment !== undefined && {
          requiresAppointment: dto.requiresAppointment,
        }),
        ...(dto.isOnlineAvailable !== undefined && {
          isOnlineAvailable: dto.isOnlineAvailable,
        }),
        ...(dto.status !== undefined && { status: dto.status }),
      },
    });

    await this.auditService.log({
      userId: user.id,
      action: 'SERVICE_UPDATED',
      resource: 'service',
      resourceId: id,
    });

    return updated;
  }

  async remove(id: string, user: AuthenticatedUserContext) {
    const existing = await this.prisma.service.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException('Service not found');
    }

    const deleted = await this.prisma.service.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        status: ServiceStatus.INACTIVE,
      },
    });

    await this.auditService.log({
      userId: user.id,
      action: 'SERVICE_DELETED',
      resource: 'service',
      resourceId: id,
    });

    return deleted;
  }
}
