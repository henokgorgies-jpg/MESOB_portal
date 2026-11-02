import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class ComplaintsService {
  constructor(private prisma: PrismaService) {}

  async submit(citizenProfileId: string | null, dto: any) {
    const referenceNumber = `CMP-${Date.now()}-${Math.random().toString(36).substr(2, 4).toUpperCase()}`;
    return this.prisma.complaint.create({
      data: {
        referenceNumber,
        citizenProfileId,
        institutionId: dto.institutionId,
        category: dto.category,
        subject: dto.subject,
        description: dto.description,
        isAnonymous: dto.isAnonymous || false,
        attachmentUrls: dto.attachmentUrls || [],
        priority: dto.priority || 2,
        resolutionDeadline: dto.resolutionDeadline
          ? new Date(dto.resolutionDeadline)
          : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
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
    // Don't leak confidential data when tracking publicly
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

  async findAll(query: any) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;
    const where: any = {};
    if (query.status) where.status = query.status;
    if (query.institutionId) where.institutionId = query.institutionId;
    if (query.category) where.category = query.category;

    const [total, data] = await this.prisma.$transaction([
      this.prisma.complaint.count({ where }),
      this.prisma.complaint.findMany({
        where,
        include: {
          institution: { select: { nameEn: true, nameAm: true } },
          citizenProfile: { include: { user: { select: { firstName: true, lastName: true } } } },
        },
        orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
        skip,
        take: limit,
      }),
    ]);
    return { data, total, page, limit };
  }

  async updateStatus(id: string, dto: { status: string; notes?: string; changedById?: string }) {
    const complaint = await this.prisma.complaint.findUnique({ where: { id } });
    if (!complaint) throw new NotFoundException('Complaint not found');
    return this.prisma.complaint.update({
      where: { id },
      data: {
        status: dto.status as any,
        resolvedAt: dto.status === 'RESOLVED' ? new Date() : undefined,
        statusHistory: {
          create: {
            fromStatus: complaint.status,
            toStatus: dto.status as any,
            changedById: dto.changedById,
            notes: dto.notes,
          },
        },
      },
    });
  }
}
