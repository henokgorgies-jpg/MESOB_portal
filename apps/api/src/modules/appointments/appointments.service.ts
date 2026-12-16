import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AppointmentStatus, Prisma } from '@prisma/client';
import * as crypto from 'node:crypto';
import { AuditService } from '../../common/services/audit.service';
import { PrismaService } from '../../prisma/prisma.service';
import {
  assertInstitutionAccess,
  AuthenticatedUserContext,
  getAllowedInstitutionIds,
} from '../shared/utils/tenant-scope.util';
import {
  CitizenAppointmentsQueryDto,
  CreateAppointmentDto,
  StaffAppointmentsQueryDto,
  UpdateAppointmentStatusDto,
} from './dto/appointments.dto';

const VALID_APPOINTMENT_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  PENDING: [
    AppointmentStatus.CONFIRMED,
    AppointmentStatus.CANCELLED,
    AppointmentStatus.RESCHEDULED,
  ],
  CONFIRMED: [
    AppointmentStatus.COMPLETED,
    AppointmentStatus.NO_SHOW,
    AppointmentStatus.CANCELLED,
    AppointmentStatus.RESCHEDULED,
  ],
  RESCHEDULED: [
    AppointmentStatus.CONFIRMED,
    AppointmentStatus.COMPLETED,
    AppointmentStatus.NO_SHOW,
    AppointmentStatus.CANCELLED,
  ],
  COMPLETED: [],
  NO_SHOW: [],
  CANCELLED: [],
};

@Injectable()
export class AppointmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  private normalizeDateUtcDay(rawDate: string): Date {
    const trimmed = String(rawDate || '').trim();
    const datePart = /^\d{4}-\d{2}-\d{2}/.test(trimmed) ? trimmed.slice(0, 10) : null;
    if (!datePart) {
      throw new BadRequestException('Invalid appointment date format (expected YYYY-MM-DD)');
    }
    const parsed = new Date(`${datePart}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== datePart) {
      throw new BadRequestException('Invalid calendar date');
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    const todayUtc = new Date(`${todayStr}T00:00:00.000Z`);
    const maxUtc = new Date(todayUtc.getTime() + 90 * 24 * 60 * 60 * 1000);

    if (parsed.getTime() < todayUtc.getTime()) {
      throw new BadRequestException('Appointment date cannot be in the past');
    }
    if (parsed.getTime() > maxUtc.getTime()) {
      throw new BadRequestException('Appointment date cannot exceed 90 days in advance');
    }
    if (parsed.getUTCDay() === 0) {
      throw new BadRequestException('Center is closed on Sundays; please choose Monday through Saturday');
    }

    return parsed;
  }

  async create(
    citizenProfileId: string,
    dto: CreateAppointmentDto,
    user: AuthenticatedUserContext,
  ) {
    if (!user?.emailVerified && !user?.phoneVerified) {
      throw new ForbiddenException('Verified email or phone is required to book appointments');
    }

    const service = await this.prisma.service.findFirst({
      where: { id: dto.serviceId, status: 'ACTIVE', deletedAt: null },
      include: { institution: { select: { id: true, status: true, deletedAt: true } } },
    });
    if (!service || !service.institution || service.institution.deletedAt !== null) {
      throw new NotFoundException('Service not found or inactive');
    }

    const appointmentDate = this.normalizeDateUtcDay(dto.appointmentDate);

    const created = await this.prisma.$transaction(async (tx) => {
      const existingConflict = await tx.appointment.findFirst({
        where: {
          citizenProfileId,
          serviceId: service.id,
          appointmentDate,
          appointmentTime: dto.appointmentTime,
          status: { in: [AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED] },
        },
        select: { id: true },
      });
      if (existingConflict) {
        throw new ConflictException(
          'You already have an active appointment for this service at the selected date and time',
        );
      }

      const matchingSlot = await tx.appointmentSlot.findFirst({
        where: {
          date: appointmentDate,
          startTime: dto.appointmentTime,
          isAvailable: true,
          OR: [
            { serviceId: service.id },
            { serviceId: null, institutionId: service.institutionId },
          ],
        },
      });

      if (matchingSlot) {
        if (matchingSlot.booked >= matchingSlot.capacity) {
          throw new ConflictException('Selected appointment slot is full');
        }
        await tx.appointmentSlot.update({
          where: { id: matchingSlot.id },
          data: { booked: { increment: 1 } },
        });
      }

      const defaultCounter = await tx.serviceCounter.findFirst({
        where: {
          institutionId: service.institutionId,
          isActive: true,
          status: 'ACTIVE',
        },
        orderBy: { number: 'asc' },
        select: { id: true },
      });

      const dateCode = appointmentDate.toISOString().slice(0, 10).replace(/-/g, '');
      const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
      const referenceNumber = `APT-${dateCode}-${suffix}`;

      return tx.appointment.create({
        data: {
          referenceNumber,
          citizenProfileId,
          serviceId: service.id,
          institutionId: service.institutionId,
          counterId: defaultCounter?.id ?? null,
          slotId: matchingSlot?.id ?? null,
          appointmentDate,
          appointmentTime: dto.appointmentTime,
          status: AppointmentStatus.CONFIRMED,
          notes: dto.notes?.trim() || null,
        },
        include: {
          service: { select: { id: true, nameAm: true, nameEn: true } },
          institution: { select: { id: true, nameAm: true, nameEn: true } },
          counter: { select: { id: true, number: true, nameAm: true, nameEn: true } },
        },
      });
    });

    await this.auditService.log({
      userId: user.id,
      action: 'APPOINTMENT_CREATED',
      resource: 'appointment',
      resourceId: created.id,
      newValues: {
        serviceId: created.serviceId,
        institutionId: created.institutionId,
        appointmentDate: appointmentDate.toISOString().slice(0, 10),
        appointmentTime: created.appointmentTime,
      },
    });

    return created;
  }

  async findMine(citizenProfileId: string, query: CitizenAppointmentsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const where: Prisma.AppointmentWhereInput = { citizenProfileId };
    if (query.status) where.status = query.status;

    const [total, data] = await this.prisma.$transaction([
      this.prisma.appointment.count({ where }),
      this.prisma.appointment.findMany({
        where,
        include: {
          service: { select: { id: true, nameAm: true, nameEn: true } },
          institution: { select: { id: true, nameAm: true, nameEn: true } },
          counter: { select: { id: true, number: true, nameAm: true, nameEn: true } },
        },
        orderBy: [{ appointmentDate: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
      }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async cancelMine(id: string, citizenProfileId: string, userId: string) {
    const existing = await this.prisma.appointment.findFirst({
      where: { id, citizenProfileId },
    });
    if (!existing) {
      throw new NotFoundException('Appointment not found');
    }
    if (
      existing.status !== AppointmentStatus.PENDING &&
      existing.status !== AppointmentStatus.CONFIRMED &&
      existing.status !== AppointmentStatus.RESCHEDULED
    ) {
      throw new BadRequestException(`Cannot cancel appointment in ${existing.status} status`);
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (existing.slotId) {
        await tx.appointmentSlot.updateMany({
          where: { id: existing.slotId, booked: { gt: 0 } },
          data: { booked: { decrement: 1 } },
        });
      }
      return tx.appointment.update({
        where: { id },
        data: { status: AppointmentStatus.CANCELLED },
        include: {
          service: { select: { id: true, nameAm: true, nameEn: true } },
          institution: { select: { id: true, nameAm: true, nameEn: true } },
          counter: { select: { id: true, number: true, nameAm: true, nameEn: true } },
        },
      });
    });

    await this.auditService.log({
      userId,
      action: 'APPOINTMENT_CANCELLED',
      resource: 'appointment',
      resourceId: id,
      oldValues: { status: existing.status },
      newValues: { status: updated.status },
    });

    return updated;
  }

  async findAll(query: StaffAppointmentsQueryDto, user: AuthenticatedUserContext) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const where: Prisma.AppointmentWhereInput = {};
    if (query.status) where.status = query.status;

    const allowedInstitutionIds = getAllowedInstitutionIds(user);
    if (allowedInstitutionIds !== null) {
      where.institutionId = { in: allowedInstitutionIds };
    } else if (query.institutionId) {
      where.institutionId = query.institutionId;
    }

    const [total, data] = await this.prisma.$transaction([
      this.prisma.appointment.count({ where }),
      this.prisma.appointment.findMany({
        where,
        include: {
          service: { select: { id: true, nameAm: true, nameEn: true } },
          institution: { select: { id: true, nameAm: true, nameEn: true } },
          counter: { select: { id: true, number: true } },
          citizenProfile: {
            include: { user: { select: { firstName: true, lastName: true, phone: true } } },
          },
        },
        orderBy: [{ appointmentDate: 'asc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
      }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async updateStatus(
    id: string,
    dto: UpdateAppointmentStatusDto,
    user: AuthenticatedUserContext,
  ) {
    const existing = await this.prisma.appointment.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Appointment not found');
    }

    assertInstitutionAccess(
      user,
      existing.institutionId,
      'Cannot modify appointment belonging to another institution',
    );

    const allowedNext = VALID_APPOINTMENT_TRANSITIONS[existing.status] ?? [];
    if (!allowedNext.includes(dto.status)) {
      throw new BadRequestException(
        `Invalid appointment status transition from ${existing.status} to ${dto.status}`,
      );
    }

    const updated = await this.prisma.appointment.update({
      where: { id },
      data: {
        status: dto.status,
        ...(dto.notes !== undefined && { notes: dto.notes.trim() || null }),
      },
    });

    await this.auditService.log({
      userId: user.id,
      action: 'APPOINTMENT_STATUS_UPDATED',
      resource: 'appointment',
      resourceId: id,
      oldValues: { status: existing.status },
      newValues: { status: dto.status },
    });

    return updated;
  }
}
