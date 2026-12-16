import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ComplaintCategory, ComplaintStatus, Prisma } from '@prisma/client';
import * as crypto from 'node:crypto';
import { AuditService } from '../../common/services/audit.service';
import { PrismaService } from '../../prisma/prisma.service';
import {
  assertInstitutionAccess,
  AuthenticatedUserContext,
  getAllowedInstitutionIds,
} from '../shared/utils/tenant-scope.util';
import {
  ComplaintsQueryDto,
  CreateComplaintDto,
  UpdateComplaintStatusDto,
} from './dto/complaints.dto';

const VALID_COMPLAINT_TRANSITIONS: Record<ComplaintStatus, ComplaintStatus[]> = {
  SUBMITTED: [
    ComplaintStatus.UNDER_REVIEW,
    ComplaintStatus.ASSIGNED,
    ComplaintStatus.IN_PROGRESS,
    ComplaintStatus.RESOLVED,
    ComplaintStatus.REJECTED,
    ComplaintStatus.CLOSED,
  ],
  UNDER_REVIEW: [
    ComplaintStatus.ASSIGNED,
    ComplaintStatus.IN_PROGRESS,
    ComplaintStatus.RESOLVED,
    ComplaintStatus.REJECTED,
    ComplaintStatus.CLOSED,
  ],
  ASSIGNED: [
    ComplaintStatus.IN_PROGRESS,
    ComplaintStatus.RESOLVED,
    ComplaintStatus.REJECTED,
    ComplaintStatus.CLOSED,
  ],
  IN_PROGRESS: [
    ComplaintStatus.RESOLVED,
    ComplaintStatus.REJECTED,
    ComplaintStatus.CLOSED,
  ],
  RESOLVED: [ComplaintStatus.CLOSED],
  REJECTED: [ComplaintStatus.CLOSED],
  CLOSED: [],
};

@Injectable()
export class ComplaintsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async submit(
    citizenProfileId: string | null,
    dto: CreateComplaintDto,
    userId?: string,
  ) {
    if (dto.institutionId) {
      const institution = await this.prisma.institution.findFirst({
        where: { id: dto.institutionId, deletedAt: null },
        select: { id: true },
      });
      if (!institution) {
        throw new BadRequestException('Referenced institution does not exist');
      }
    }

    const normalizedCategory: ComplaintCategory =
      dto.category === 'DELAY' ? ComplaintCategory.SERVICE_DELAY : dto.category;

    const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const referenceNumber = `CMP-${Date.now()}-${suffix}`;
    const created = await this.prisma.complaint.create({
      data: {
        referenceNumber,
        citizenProfileId: dto.isAnonymous ? null : citizenProfileId,
        institutionId: dto.institutionId ?? null,
        category: normalizedCategory,
        subject: dto.subject.trim(),
        description: dto.description.trim(),
        isAnonymous: dto.isAnonymous ?? false,
        isConfidential: true,
        attachmentUrls: dto.attachmentUrls ?? [],
        priority: dto.priority ?? 2,
        resolutionDeadline: dto.resolutionDeadline
          ? new Date(dto.resolutionDeadline)
          : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    await this.auditService.log({
      userId: dto.isAnonymous ? null : (userId ?? null),
      action: 'COMPLAINT_SUBMITTED',
      resource: 'complaint',
      resourceId: created.id,
      newValues: {
        institutionId: created.institutionId,
        category: created.category,
        isAnonymous: created.isAnonymous,
      },
    });

    return created;
  }

  async track(referenceNumber: string) {
    const complaint = await this.prisma.complaint.findFirst({
      where: { referenceNumber },
      include: {
        institution: { select: { nameEn: true, nameAm: true } },
        statusHistory: { orderBy: { changedAt: 'asc' } },
      },
    });
    if (!complaint) throw new NotFoundException('Complaint not found');
    return {
      referenceNumber: complaint.referenceNumber,
      status: complaint.status,
      category: complaint.category,
      subject: complaint.subject,
      institution: complaint.institution,
      createdAt: complaint.createdAt,
      statusHistory: complaint.statusHistory.map((sh) => ({
        toStatus: sh.toStatus,
        changedAt: sh.changedAt,
        notes: sh.notes,
      })),
    };
  }

  async findAll(query: ComplaintsQueryDto, user: AuthenticatedUserContext) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const where: Prisma.ComplaintWhereInput = {};
    if (query.status) where.status = query.status;
    if (query.category) where.category = query.category;

    const allowedInstitutionIds = getAllowedInstitutionIds(user);
    if (allowedInstitutionIds !== null) {
      where.institutionId = { in: allowedInstitutionIds };
    } else if (query.institutionId) {
      where.institutionId = query.institutionId;
    }

    const [total, rawData] = await this.prisma.$transaction([
      this.prisma.complaint.count({ where }),
      this.prisma.complaint.findMany({
        where,
        include: {
          institution: { select: { nameEn: true, nameAm: true } },
          citizenProfile: {
            include: { user: { select: { firstName: true, lastName: true } } },
          },
        },
        orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
        skip,
        take: limit,
      }),
    ]);

    const data = rawData.map((item) => {
      if (item.isAnonymous || item.isConfidential) {
        return {
          ...item,
          citizenProfileId: null,
          citizenProfile: null,
        };
      }
      return item;
    });

    return { data, total, page, limit };
  }

  async updateStatus(
    id: string,
    dto: UpdateComplaintStatusDto,
    user: AuthenticatedUserContext,
  ) {
    const complaint = await this.prisma.complaint.findUnique({ where: { id } });
    if (!complaint) throw new NotFoundException('Complaint not found');

    assertInstitutionAccess(
      user,
      complaint.institutionId,
      'Cannot modify complaint belonging to another institution',
    );

    const allowedNext = VALID_COMPLAINT_TRANSITIONS[complaint.status] ?? [];
    if (!allowedNext.includes(dto.status)) {
      throw new BadRequestException(
        `Invalid complaint status transition from ${complaint.status} to ${dto.status}`,
      );
    }

    const updated = await this.prisma.complaint.update({
      where: { id },
      data: {
        status: dto.status,
        resolvedAt: dto.status === ComplaintStatus.RESOLVED ? new Date() : undefined,
        statusHistory: {
          create: {
            fromStatus: complaint.status,
            toStatus: dto.status,
            changedById: user.id,
            notes: dto.notes,
          },
        },
      },
    });

    await this.auditService.log({
      userId: user.id,
      action: 'COMPLAINT_STATUS_UPDATED',
      resource: 'complaint',
      resourceId: id,
      oldValues: { status: complaint.status },
      newValues: { status: dto.status, notes: dto.notes },
    });

    return updated;
  }

  async findMine(citizenProfileId: string, query: ComplaintsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const where: Prisma.ComplaintWhereInput = { citizenProfileId };
    if (query.status) where.status = query.status;
    if (query.category) where.category = query.category;

    const [total, data] = await this.prisma.$transaction([
      this.prisma.complaint.count({ where }),
      this.prisma.complaint.findMany({
        where,
        include: {
          institution: { select: { id: true, nameEn: true, nameAm: true } },
          statusHistory: {
            orderBy: { changedAt: 'asc' },
            select: { id: true, toStatus: true, notes: true, changedAt: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }
}
