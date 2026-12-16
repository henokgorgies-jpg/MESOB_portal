import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ApplicationStatus, Prisma } from '@prisma/client';
import * as crypto from 'node:crypto';
import { AuditService } from '../../common/services/audit.service';
import {
  deleteStoredDocumentIfExists,
  readStoredDocumentBuffer,
  UploadedDocumentFile,
  validateUploadedDocument,
  writeStoredDocument,
} from '../../common/utils/file-upload.util';
import { PrismaService } from '../../prisma/prisma.service';
import {
  assertInstitutionAccess,
  AuthenticatedUserContext,
  getAllowedInstitutionIds,
} from '../shared/utils/tenant-scope.util';
import {
  CitizenApplicationsQueryDto,
  CreateApplicationDto,
  StaffApplicationsQueryDto,
  UpdateApplicationStatusDto,
} from './dto/applications.dto';

const VALID_APPLICATION_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  DRAFT: [ApplicationStatus.SUBMITTED, ApplicationStatus.CANCELLED],
  SUBMITTED: [
    ApplicationStatus.UNDER_REVIEW,
    ApplicationStatus.ADDITIONAL_INFO_REQUIRED,
    ApplicationStatus.APPROVED,
    ApplicationStatus.REJECTED,
    ApplicationStatus.CANCELLED,
  ],
  UNDER_REVIEW: [
    ApplicationStatus.ADDITIONAL_INFO_REQUIRED,
    ApplicationStatus.APPROVED,
    ApplicationStatus.REJECTED,
    ApplicationStatus.COMPLETED,
    ApplicationStatus.CANCELLED,
  ],
  ADDITIONAL_INFO_REQUIRED: [
    ApplicationStatus.SUBMITTED,
    ApplicationStatus.UNDER_REVIEW,
    ApplicationStatus.APPROVED,
    ApplicationStatus.REJECTED,
    ApplicationStatus.CANCELLED,
  ],
  APPROVED: [
    ApplicationStatus.COMPLETED,
    ApplicationStatus.CLOSED,
    ApplicationStatus.CANCELLED,
  ],
  REJECTED: [ApplicationStatus.CLOSED],
  COMPLETED: [ApplicationStatus.CLOSED],
  CLOSED: [],
  CANCELLED: [],
};

@Injectable()
export class ApplicationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async create(
    citizenProfileId: string,
    dto: CreateApplicationDto,
    user: AuthenticatedUserContext,
  ) {
    if (!user?.emailVerified && !user?.phoneVerified) {
      throw new ForbiddenException('Verified email or phone is required to create applications');
    }

    const service = await this.prisma.service.findFirst({
      where: {
        id: dto.serviceId,
        status: 'ACTIVE',
        deletedAt: null,
      },
    });
    if (!service) {
      throw new NotFoundException('Service not found or inactive');
    }
    if (!service.isOnlineAvailable || service.deliveryMode === 'IN_PERSON') {
      throw new BadRequestException('Selected service is not available for online application');
    }

    const randomSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    const referenceNumber = `APP-${Date.now()}-${randomSuffix}`;
    const application = await this.prisma.application.create({
      data: {
        referenceNumber,
        citizenProfileId,
        serviceId: service.id,
        notes: dto.notes,
        status: ApplicationStatus.DRAFT,
        fieldValues: dto.fieldValues
          ? {
              create: dto.fieldValues.map((fv) => ({
                fieldName: fv.fieldName,
                fieldValue: fv.fieldValue,
              })),
            }
          : undefined,
      },
      include: { service: { include: { institution: true } } },
    });

    await this.auditService.log({
      userId: user.id,
      action: 'APPLICATION_CREATED',
      resource: 'application',
      resourceId: application.id,
      newValues: { serviceId: service.id, status: application.status },
    });

    return application;
  }

  async submit(id: string, citizenProfileId: string, userId?: string) {
    const app = await this.prisma.application.findFirst({
      where: { id, citizenProfileId },
    });
    if (!app) {
      throw new NotFoundException('Application not found or cannot be submitted');
    }
    if (
      app.status !== ApplicationStatus.DRAFT &&
      app.status !== ApplicationStatus.ADDITIONAL_INFO_REQUIRED
    ) {
      throw new BadRequestException('Only draft or additional-info applications can be submitted');
    }

    const updated = await this.prisma.application.update({
      where: { id },
      data: {
        status: ApplicationStatus.SUBMITTED,
        submittedAt: app.submittedAt ?? new Date(),
        statusHistory: {
          create: {
            fromStatus: app.status,
            toStatus: ApplicationStatus.SUBMITTED,
            changedById: userId,
            notes:
              app.status === ApplicationStatus.ADDITIONAL_INFO_REQUIRED
                ? 'Resubmitted by citizen with updated details'
                : 'Submitted by citizen',
          },
        },
      },
    });

    await this.auditService.log({
      userId: userId ?? null,
      action: 'APPLICATION_SUBMITTED',
      resource: 'application',
      resourceId: id,
      oldValues: { status: app.status },
      newValues: { status: updated.status },
    });

    return updated;
  }

  async findMine(citizenProfileId: string, query: CitizenApplicationsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;
    const where: Prisma.ApplicationWhereInput = { citizenProfileId };
    if (query.status) where.status = query.status;

    const [total, data] = await this.prisma.$transaction([
      this.prisma.application.count({ where }),
      this.prisma.application.findMany({
        where,
        include: { service: { include: { institution: true } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);
    return { data, total, page, limit };
  }

  async findOne(id: string, citizenProfileId: string) {
    const app = await this.prisma.application.findFirst({
      where: { id, citizenProfileId },
      include: {
        service: { include: { institution: true, requirements: true } },
        fieldValues: true,
        documents: true,
        statusHistory: { orderBy: { changedAt: 'desc' } },
        assignments: true,
      },
    });
    if (!app) throw new NotFoundException('Application not found');
    return app;
  }

  async uploadDocument(
    applicationId: string,
    citizenProfileId: string,
    userId: string,
    file: UploadedDocumentFile | undefined,
    documentType?: string,
  ) {
    const app = await this.prisma.application.findFirst({
      where: { id: applicationId, citizenProfileId },
      select: { id: true, status: true },
    });
    if (!app) {
      throw new NotFoundException('Application not found');
    }
    if (
      app.status !== ApplicationStatus.DRAFT &&
      app.status !== ApplicationStatus.ADDITIONAL_INFO_REQUIRED
    ) {
      throw new BadRequestException(
        'Documents can only be modified while application is in DRAFT or ADDITIONAL_INFO_REQUIRED status',
      );
    }

    const existingCount = await this.prisma.applicationDocument.count({
      where: { applicationId },
    });
    if (existingCount >= 20) {
      throw new BadRequestException('Maximum document limit (20) reached for this application');
    }

    const metadata = validateUploadedDocument(file);
    const cleanDocType = (documentType || 'SUPPORTING_DOCUMENT')
      .trim()
      .replace(/[^a-zA-Z0-9_\- ]+/g, '_')
      .slice(0, 100) || 'SUPPORTING_DOCUMENT';

    await writeStoredDocument(applicationId, metadata, file!.buffer);

    let created;
    try {
      created = await this.prisma.applicationDocument.create({
        data: {
          id: metadata.docId,
          applicationId,
          documentType: cleanDocType,
          fileName: metadata.safeOriginalName,
          fileUrl: `/api/v1/applications/${applicationId}/documents/${metadata.docId}`,
          fileSize: metadata.fileSize,
          mimeType: metadata.canonicalMime,
        },
      });
    } catch (error) {
      await deleteStoredDocumentIfExists(applicationId, metadata.docId, metadata.canonicalMime);
      throw error;
    }

    await this.auditService.log({
      userId,
      action: 'APPLICATION_DOCUMENT_UPLOADED',
      resource: 'application_document',
      resourceId: created.id,
      newValues: {
        applicationId,
        documentType: cleanDocType,
        fileSize: metadata.fileSize,
        mimeType: metadata.canonicalMime,
      },
    });

    return created;
  }

  async deleteDocument(
    applicationId: string,
    docId: string,
    citizenProfileId: string,
    userId: string,
  ) {
    const app = await this.prisma.application.findFirst({
      where: { id: applicationId, citizenProfileId },
      select: { id: true, status: true },
    });
    if (!app) {
      throw new NotFoundException('Application not found');
    }
    if (
      app.status !== ApplicationStatus.DRAFT &&
      app.status !== ApplicationStatus.ADDITIONAL_INFO_REQUIRED
    ) {
      throw new BadRequestException(
        'Documents cannot be deleted after application submission',
      );
    }

    const doc = await this.prisma.applicationDocument.findFirst({
      where: { id: docId, applicationId },
    });
    if (!doc) {
      throw new NotFoundException('Document not found');
    }

    await this.prisma.applicationDocument.delete({ where: { id: doc.id } });
    await deleteStoredDocumentIfExists(applicationId, doc.id, doc.mimeType);

    await this.auditService.log({
      userId,
      action: 'APPLICATION_DOCUMENT_DELETED',
      resource: 'application_document',
      resourceId: doc.id,
      oldValues: { applicationId, documentType: doc.documentType },
    });

    return { deleted: true, id: doc.id };
  }

  async getAuthorizedDocument(
    applicationId: string,
    docId: string,
    user: AuthenticatedUserContext,
  ) {
    const doc = await this.prisma.applicationDocument.findFirst({
      where: { id: docId, applicationId },
      include: {
        application: {
          include: {
            service: { select: { institutionId: true } },
            citizenProfile: { select: { userId: true } },
          },
        },
      },
    });
    if (!doc || !doc.application) {
      throw new NotFoundException('Document not found');
    }

    const isOwner = doc.application.citizenProfile?.userId === user.id;
    const isStaff = (user.roles ?? []).some((role) =>
      [
        'super_admin',
        'mesob_admin',
        'mesob_manager',
        'institution_admin',
        'service_officer',
      ].includes(role),
    );

    if (!isOwner) {
      if (!isStaff) {
        throw new ForbiddenException('Access denied for this application document');
      }
      assertInstitutionAccess(
        user,
        doc.application.service?.institutionId,
        'Cannot access document belonging to another institution',
      );
    }

    const buffer = await readStoredDocumentBuffer(applicationId, doc.id, doc.mimeType);
    return {
      id: doc.id,
      fileName: doc.fileName,
      mimeType: doc.mimeType,
      fileSize: buffer.length,
      buffer,
    };
  }

  async findOneForStaff(id: string, user: AuthenticatedUserContext) {
    const app = await this.prisma.application.findUnique({
      where: { id },
      include: {
        service: { include: { institution: true, requirements: true } },
        citizenProfile: {
          include: {
            user: { select: { id: true, firstName: true, lastName: true, phone: true, email: true } },
          },
        },
        fieldValues: true,
        documents: true,
        statusHistory: { orderBy: { changedAt: 'desc' } },
        assignments: true,
      },
    });
    if (!app) {
      throw new NotFoundException('Application not found');
    }

    assertInstitutionAccess(
      user,
      app.service?.institutionId,
      'Cannot view application belonging to another institution',
    );

    return app;
  }

  async updateStatus(
    id: string,
    dto: UpdateApplicationStatusDto,
    user: AuthenticatedUserContext,
  ) {
    const app = await this.prisma.application.findUnique({
      where: { id },
      include: { service: true },
    });
    if (!app) throw new NotFoundException('Application not found');

    assertInstitutionAccess(
      user,
      app.service?.institutionId,
      'Cannot modify application belonging to another institution',
    );

    const allowedNext = VALID_APPLICATION_TRANSITIONS[app.status] ?? [];
    if (!allowedNext.includes(dto.status)) {
      throw new BadRequestException(
        `Invalid status transition from ${app.status} to ${dto.status}`,
      );
    }

    const updated = await this.prisma.application.update({
      where: { id },
      data: {
        status: dto.status,
        completedAt: dto.status === ApplicationStatus.COMPLETED ? new Date() : undefined,
        statusHistory: {
          create: {
            fromStatus: app.status,
            toStatus: dto.status,
            changedById: user.id,
            notes: dto.notes,
          },
        },
      },
    });

    await this.auditService.log({
      userId: user.id,
      action: 'APPLICATION_STATUS_UPDATED',
      resource: 'application',
      resourceId: id,
      oldValues: { status: app.status },
      newValues: { status: dto.status, notes: dto.notes },
    });

    return updated;
  }

  async findAll(query: StaffApplicationsQueryDto, user: AuthenticatedUserContext) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const where: Prisma.ApplicationWhereInput = {};
    if (query.status) where.status = query.status;
    if (query.search?.trim()) {
      const term = query.search.trim();
      where.OR = [
        { referenceNumber: { contains: term, mode: 'insensitive' } },
        { service: { nameEn: { contains: term, mode: 'insensitive' } } },
        { service: { nameAm: { contains: term, mode: 'insensitive' } } },
        { citizenProfile: { user: { firstName: { contains: term, mode: 'insensitive' } } } },
        { citizenProfile: { user: { lastName: { contains: term, mode: 'insensitive' } } } },
      ];
    }

    const allowedInstitutionIds = getAllowedInstitutionIds(user);
    if (allowedInstitutionIds !== null) {
      where.service = { institutionId: { in: allowedInstitutionIds } };
    } else if (query.institutionId) {
      where.service = { institutionId: query.institutionId };
    }

    const [total, data] = await this.prisma.$transaction([
      this.prisma.application.count({ where }),
      this.prisma.application.findMany({
        where,
        include: {
          service: { include: { institution: true } },
          citizenProfile: {
            include: { user: { select: { firstName: true, lastName: true, phone: true } } },
          },
          _count: { select: { documents: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }
}
