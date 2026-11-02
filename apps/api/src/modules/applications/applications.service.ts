import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class ApplicationsService {
  constructor(private prisma: PrismaService) {}

  async create(citizenProfileId: string, dto: { serviceId: string; fieldValues?: any[]; notes?: string }) {
    const referenceNumber = `APP-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
    const application = await this.prisma.application.create({
      data: {
        referenceNumber,
        citizenProfileId,
        serviceId: dto.serviceId,
        notes: dto.notes,
        status: 'DRAFT',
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
    return application;
  }

  async submit(id: string, citizenProfileId: string) {
    const app = await this.prisma.application.findFirst({
      where: { id, citizenProfileId, status: 'DRAFT' },
    });
    if (!app) throw new NotFoundException('Application not found or cannot be submitted');
    return this.prisma.application.update({
      where: { id },
      data: {
        status: 'SUBMITTED',
        submittedAt: new Date(),
        statusHistory: {
          create: { fromStatus: 'DRAFT', toStatus: 'SUBMITTED', notes: 'Submitted by citizen' },
        },
      },
    });
  }

  async findMine(citizenProfileId: string, query: any) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;
    const where: any = { citizenProfileId };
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

  async updateStatus(id: string, dto: { status: string; notes?: string; changedById?: string }) {
    const app = await this.prisma.application.findUnique({ where: { id } });
    if (!app) throw new NotFoundException('Application not found');
    return this.prisma.application.update({
      where: { id },
      data: {
        status: dto.status as any,
        completedAt: dto.status === 'COMPLETED' ? new Date() : undefined,
        statusHistory: {
          create: {
            fromStatus: app.status,
            toStatus: dto.status as any,
            changedById: dto.changedById,
            notes: dto.notes,
          },
        },
      },
    });
  }

  async findAll(query: any) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;
    const where: any = {};
    if (query.status) where.status = query.status;
    if (query.institutionId) where.service = { institutionId: query.institutionId };

    const [total, data] = await this.prisma.$transaction([
      this.prisma.application.count({ where }),
      this.prisma.application.findMany({
        where,
        include: {
          service: { include: { institution: true } },
          citizenProfile: { include: { user: { select: { firstName: true, lastName: true, phone: true } } } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);
    return { data, total, page, limit };
  }
}
