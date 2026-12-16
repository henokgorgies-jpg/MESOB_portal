import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CounterStatus, Prisma, QueuePriority, QueueStatus } from '@prisma/client';
import * as crypto from 'node:crypto';
import { AuditService } from '../../common/services/audit.service';
import { PrismaService } from '../../prisma/prisma.service';
import {
  AuthenticatedUserContext,
  getAllowedInstitutionIds,
} from '../shared/utils/tenant-scope.util';
import {
  CreateCounterDto,
  IssueTicketDto,
  UpdateCounterStatusDto,
} from './dto/queue.dto';

@Injectable()
export class QueueService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  private assertCounterInstitutionAccess(
    user: AuthenticatedUserContext,
    institutionId: string | null | undefined,
    message: string,
  ): void {
    const allowedInstitutionIds = getAllowedInstitutionIds(user);
    if (allowedInstitutionIds === null) {
      return;
    }
    const scopedIds = user.institutionIds ?? allowedInstitutionIds;
    if (!institutionId || !scopedIds.includes(institutionId)) {
      throw new ForbiddenException(message);
    }
  }

  async issueTicket(dto: IssueTicketDto, user?: AuthenticatedUserContext) {
    const service = await this.prisma.service.findFirst({
      where: {
        id: dto.serviceId,
        status: 'ACTIVE',
        deletedAt: null,
      },
      select: { id: true, institutionId: true },
    });
    if (!service) {
      throw new NotFoundException('Service not found or inactive');
    }

    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);

    let ticket: Awaited<ReturnType<typeof this.prisma.queueTicket.create>> | null = null;
    for (let attempt = 0; attempt < 8; attempt++) {
      const count = await this.prisma.queueTicket.count({
        where: { createdAt: { gte: startOfDay } },
      });
      const seq = String(count + 1 + attempt).padStart(4, '0');
      const ticketNumber =
        attempt === 0
          ? `T${dateStr}-${seq}`
          : `T${dateStr}-${seq}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

      try {
        ticket = await this.prisma.queueTicket.create({
          data: {
            ticketNumber,
            serviceId: service.id,
            citizenVisitId: dto.visitId ?? null,
            priority: dto.priority ?? QueuePriority.NORMAL,
            status: QueueStatus.WAITING,
          },
          include: {
            service: { include: { institution: true } },
          },
        });
        break;
      } catch (error: unknown) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002'
        ) {
          continue;
        }
        throw error;
      }
    }

    if (!ticket) {
      throw new ConflictException('Unable to allocate unique ticket number, please retry');
    }

    await this.auditService.log({
      userId: user?.id ?? null,
      action: 'QUEUE_TICKET_ISSUED',
      resource: 'queue_ticket',
      resourceId: ticket.id,
      newValues: { serviceId: service.id, priority: ticket.priority, status: ticket.status },
    });

    return ticket;
  }

  async getWaitingList(serviceId?: string, institutionId?: string) {
    const where: Prisma.QueueTicketWhereInput = { status: QueueStatus.WAITING };
    if (serviceId) where.serviceId = serviceId;
    if (institutionId) where.service = { institutionId };

    return this.prisma.queueTicket.findMany({
      where,
      select: {
        id: true,
        ticketNumber: true,
        priority: true,
        status: true,
        calledAt: true,
        createdAt: true,
        service: {
          select: {
            id: true,
            code: true,
            nameAm: true,
            nameEn: true,
            institutionId: true,
          },
        },
        counter: {
          select: {
            id: true,
            number: true,
            nameAm: true,
            nameEn: true,
          },
        },
      },
      orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async getCounters(user: AuthenticatedUserContext, includeInactive = false) {
    const allowedInstitutionIds = getAllowedInstitutionIds(user);
    const where: Prisma.ServiceCounterWhereInput = {};
    if (!includeInactive) {
      where.isActive = true;
      where.status = CounterStatus.ACTIVE;
    }
    if (allowedInstitutionIds !== null) {
      where.institutionId = { in: allowedInstitutionIds };
    }

    return this.prisma.serviceCounter.findMany({
      where,
      select: {
        id: true,
        number: true,
        nameAm: true,
        nameEn: true,
        institutionId: true,
        status: true,
        isActive: true,
        institution: {
          select: {
            id: true,
            nameAm: true,
            nameEn: true,
            acronym: true,
          },
        },
      },
      orderBy: [{ number: 'asc' }, { nameEn: 'asc' }],
    });
  }

  async createCounter(dto: CreateCounterDto, user: AuthenticatedUserContext) {
    this.assertCounterInstitutionAccess(
      user,
      dto.institutionId,
      'Cannot create a counter belonging to another institution',
    );

    const institution = await this.prisma.institution.findFirst({
      where: { id: dto.institutionId, deletedAt: null },
      select: { id: true },
    });
    if (!institution) {
      throw new NotFoundException('Institution not found');
    }

    const existing = await this.prisma.serviceCounter.findFirst({
      where: { institutionId: dto.institutionId, number: dto.number.trim() },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('Counter number already exists for this institution');
    }

    const created = await this.prisma.serviceCounter.create({
      data: {
        number: dto.number.trim(),
        nameAm: dto.nameAm.trim(),
        nameEn: dto.nameEn.trim(),
        institutionId: dto.institutionId,
        status: CounterStatus.ACTIVE,
        isActive: true,
      },
      include: {
        institution: { select: { id: true, nameAm: true, nameEn: true, acronym: true } },
      },
    });

    await this.auditService.log({
      userId: user.id,
      action: 'SERVICE_COUNTER_CREATED',
      resource: 'service_counter',
      resourceId: created.id,
      newValues: { number: created.number, institutionId: created.institutionId },
    });

    return created;
  }

  async updateCounterStatus(
    id: string,
    dto: UpdateCounterStatusDto,
    user: AuthenticatedUserContext,
  ) {
    const existing = await this.prisma.serviceCounter.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Service counter not found');
    }

    this.assertCounterInstitutionAccess(
      user,
      existing.institutionId,
      'Cannot modify a counter belonging to another institution',
    );

    const updated = await this.prisma.serviceCounter.update({
      where: { id },
      data: {
        ...(dto.status !== undefined && { status: dto.status }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      },
      include: {
        institution: { select: { id: true, nameAm: true, nameEn: true, acronym: true } },
      },
    });

    await this.auditService.log({
      userId: user.id,
      action: 'SERVICE_COUNTER_UPDATED',
      resource: 'service_counter',
      resourceId: id,
      oldValues: { status: existing.status, isActive: existing.isActive },
      newValues: { status: updated.status, isActive: updated.isActive },
    });

    return updated;
  }

  async callNext(counterId: string, user: AuthenticatedUserContext) {
    const counter = await this.prisma.serviceCounter.findUnique({
      where: { id: counterId },
    });
    if (!counter || !counter.isActive || counter.status !== CounterStatus.ACTIVE) {
      throw new NotFoundException('Service counter not found or inactive');
    }

    this.assertCounterInstitutionAccess(
      user,
      counter.institutionId,
      'Cannot operate a counter belonging to another institution',
    );

    let claimed:
      | {
          id: string;
          ticketNumber: string;
          priority: QueuePriority;
          status: QueueStatus;
          calledAt: Date | null;
          service: { id: string; code: string; nameAm: string; nameEn: string; institutionId: string };
          counter: { id: string; number: string; nameAm: string; nameEn: string; institutionId: string } | null;
        }
      | null = null;

    for (let attempt = 0; attempt < 5; attempt++) {
      claimed = await this.prisma.$transaction(async (tx) => {
        const candidate = await tx.queueTicket.findFirst({
          where: {
            status: QueueStatus.WAITING,
            service: { institutionId: counter.institutionId },
          },
          orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
          select: { id: true },
        });
        if (!candidate) {
          return null;
        }

        const claimResult = await tx.queueTicket.updateMany({
          where: { id: candidate.id, status: QueueStatus.WAITING },
          data: {
            status: QueueStatus.CALLED,
            counterId: counter.id,
            calledAt: new Date(),
          },
        });
        if (claimResult.count !== 1) {
          return null;
        }

        await tx.queueEvent.create({
          data: {
            ticketId: candidate.id,
            eventType: 'CALLED',
            performedById: user.id,
          },
        });

        return tx.queueTicket.findUnique({
          where: { id: candidate.id },
          select: {
            id: true,
            ticketNumber: true,
            priority: true,
            status: true,
            calledAt: true,
            service: {
              select: {
                id: true,
                code: true,
                nameAm: true,
                nameEn: true,
                institutionId: true,
              },
            },
            counter: {
              select: {
                id: true,
                number: true,
                nameAm: true,
                nameEn: true,
                institutionId: true,
              },
            },
          },
        });
      });

      if (claimed) {
        break;
      }

      const remaining = await this.prisma.queueTicket.count({
        where: {
          status: QueueStatus.WAITING,
          service: { institutionId: counter.institutionId },
        },
      });
      if (remaining === 0) {
        return null;
      }
    }

    if (!claimed) {
      return null;
    }

    await this.auditService.log({
      userId: user.id,
      action: 'QUEUE_TICKET_CALLED',
      resource: 'queue_ticket',
      resourceId: claimed.id,
      newValues: { counterId: counter.id, status: claimed.status },
    });

    return claimed;
  }

  async getDisplayBoard(institutionId?: string) {
    const serviceFilter: Prisma.QueueTicketWhereInput = institutionId
      ? { service: { institutionId } }
      : {};

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const [activeCalls, waitingList, counters, avgWait] = await this.prisma.$transaction([
      this.prisma.queueTicket.findMany({
        where: {
          status: { in: [QueueStatus.CALLED, QueueStatus.IN_SERVICE] },
          ...serviceFilter,
        },
        select: {
          id: true,
          ticketNumber: true,
          priority: true,
          status: true,
          calledAt: true,
          serviceStartAt: true,
          service: {
            select: {
              id: true,
              code: true,
              nameAm: true,
              nameEn: true,
              institution: {
                select: { id: true, nameAm: true, nameEn: true },
              },
            },
          },
          counter: {
            select: { id: true, number: true, nameAm: true, nameEn: true },
          },
        },
        orderBy: [{ calledAt: 'desc' }, { updatedAt: 'desc' }],
        take: 20,
      }),
      this.prisma.queueTicket.findMany({
        where: {
          status: QueueStatus.WAITING,
          ...serviceFilter,
        },
        select: {
          id: true,
          ticketNumber: true,
          priority: true,
          status: true,
          createdAt: true,
          service: {
            select: { id: true, code: true, nameAm: true, nameEn: true },
          },
        },
        orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
        take: 50,
      }),
      this.prisma.serviceCounter.findMany({
        where: {
          isActive: true,
          status: CounterStatus.ACTIVE,
          ...(institutionId ? { institutionId } : {}),
        },
        select: {
          id: true,
          number: true,
          nameAm: true,
          nameEn: true,
          institution: {
            select: { id: true, nameAm: true, nameEn: true },
          },
        },
        orderBy: [{ number: 'asc' }],
      }),
      this.prisma.queueTicket.aggregate({
        where: {
          createdAt: { gte: startOfDay },
          waitTimeMinutes: { not: null },
          ...serviceFilter,
        },
        _avg: { waitTimeMinutes: true },
      }),
    ]);

    const activeByCounterId = new Map<string, (typeof activeCalls)[number]>();
    for (const ticket of activeCalls) {
      if (ticket.counter?.id && !activeByCounterId.has(ticket.counter.id)) {
        activeByCounterId.set(ticket.counter.id, ticket);
      }
    }

    const counterStates = counters.map((counter) => {
      const current = activeByCounterId.get(counter.id) ?? null;
      return {
        counterId: counter.id,
        counterNumber: counter.number,
        counterNameAm: counter.nameAm,
        counterNameEn: counter.nameEn,
        institutionNameAm: counter.institution?.nameAm ?? null,
        institutionNameEn: counter.institution?.nameEn ?? null,
        ticketNumber: current?.ticketNumber ?? null,
        status: current?.status ?? 'IDLE',
        serviceNameAm: current?.service?.nameAm ?? null,
        serviceNameEn: current?.service?.nameEn ?? null,
      };
    });

    return {
      currentCall: activeCalls[0] ?? null,
      activeCalls,
      counters: counterStates,
      waitingList,
      waitingCount: waitingList.length,
      avgWaitMinutes: Math.round(avgWait._avg.waitTimeMinutes ?? 0),
    };
  }

  async startService(ticketId: string, user: AuthenticatedUserContext) {
    const existing = await this.prisma.queueTicket.findUnique({
      where: { id: ticketId },
      include: { service: true, counter: true },
    });
    if (!existing) {
      throw new NotFoundException('Queue ticket not found');
    }

    const scopeInstitutionId = existing.counter?.institutionId ?? existing.service?.institutionId;
    this.assertCounterInstitutionAccess(
      user,
      scopeInstitutionId,
      'Cannot operate queue ticket belonging to another institution',
    );

    if (existing.status !== QueueStatus.CALLED) {
      throw new BadRequestException(
        `Ticket must be in CALLED state to start service (current: ${existing.status})`,
      );
    }

    const updated = await this.prisma.queueTicket.update({
      where: { id: ticketId },
      data: {
        status: QueueStatus.IN_SERVICE,
        serviceStartAt: new Date(),
        events: { create: { eventType: 'START', performedById: user.id } },
      },
    });

    await this.auditService.log({
      userId: user.id,
      action: 'QUEUE_SERVICE_STARTED',
      resource: 'queue_ticket',
      resourceId: ticketId,
      oldValues: { status: existing.status },
      newValues: { status: updated.status },
    });

    return updated;
  }

  async completeService(ticketId: string, user: AuthenticatedUserContext) {
    const existing = await this.prisma.queueTicket.findUnique({
      where: { id: ticketId },
      include: { service: true, counter: true },
    });
    if (!existing) {
      throw new NotFoundException('Queue ticket not found');
    }

    const scopeInstitutionId = existing.counter?.institutionId ?? existing.service?.institutionId;
    this.assertCounterInstitutionAccess(
      user,
      scopeInstitutionId,
      'Cannot operate queue ticket belonging to another institution',
    );

    if (existing.status !== QueueStatus.IN_SERVICE) {
      throw new BadRequestException(
        `Ticket must be in IN_SERVICE state to complete (current: ${existing.status})`,
      );
    }

    const now = new Date();
    const serviceTime = existing.serviceStartAt
      ? Math.round((now.getTime() - existing.serviceStartAt.getTime()) / 60000)
      : null;
    const waitTime = existing.calledAt
      ? Math.round((existing.calledAt.getTime() - existing.createdAt.getTime()) / 60000)
      : null;

    const updated = await this.prisma.queueTicket.update({
      where: { id: ticketId },
      data: {
        status: QueueStatus.COMPLETED,
        serviceEndAt: now,
        waitTimeMinutes: waitTime,
        serviceTimeMinutes: serviceTime,
        events: { create: { eventType: 'COMPLETE', performedById: user.id } },
      },
    });

    await this.auditService.log({
      userId: user.id,
      action: 'QUEUE_SERVICE_COMPLETED',
      resource: 'queue_ticket',
      resourceId: ticketId,
      oldValues: { status: existing.status },
      newValues: { status: updated.status },
    });

    return updated;
  }

  async noShow(ticketId: string, user: AuthenticatedUserContext) {
    const existing = await this.prisma.queueTicket.findUnique({
      where: { id: ticketId },
      include: { service: true, counter: true },
    });
    if (!existing) {
      throw new NotFoundException('Queue ticket not found');
    }

    const scopeInstitutionId = existing.counter?.institutionId ?? existing.service?.institutionId;
    this.assertCounterInstitutionAccess(
      user,
      scopeInstitutionId,
      'Cannot operate queue ticket belonging to another institution',
    );

    if (
      existing.status !== QueueStatus.CALLED &&
      existing.status !== QueueStatus.IN_SERVICE
    ) {
      throw new BadRequestException(
        `Ticket must be CALLED or IN_SERVICE to mark NO_SHOW (current: ${existing.status})`,
      );
    }

    const updated = await this.prisma.queueTicket.update({
      where: { id: ticketId },
      data: {
        status: QueueStatus.NO_SHOW,
        noShowAt: new Date(),
        events: { create: { eventType: 'NO_SHOW', performedById: user.id } },
      },
    });

    await this.auditService.log({
      userId: user.id,
      action: 'QUEUE_TICKET_NO_SHOW',
      resource: 'queue_ticket',
      resourceId: ticketId,
      oldValues: { status: existing.status },
      newValues: { status: updated.status },
    });

    return updated;
  }

  async getDailyStats(date?: string) {
    const d = date ? new Date(date) : new Date();
    d.setHours(0, 0, 0, 0);
    const end = new Date(d);
    end.setHours(23, 59, 59, 999);

    const [total, waiting, inService, completed, noShow] = await this.prisma.$transaction([
      this.prisma.queueTicket.count({ where: { createdAt: { gte: d, lte: end } } }),
      this.prisma.queueTicket.count({
        where: { createdAt: { gte: d, lte: end }, status: QueueStatus.WAITING },
      }),
      this.prisma.queueTicket.count({
        where: { createdAt: { gte: d, lte: end }, status: QueueStatus.IN_SERVICE },
      }),
      this.prisma.queueTicket.count({
        where: { createdAt: { gte: d, lte: end }, status: QueueStatus.COMPLETED },
      }),
      this.prisma.queueTicket.count({
        where: { createdAt: { gte: d, lte: end }, status: QueueStatus.NO_SHOW },
      }),
    ]);

    const avgWait = await this.prisma.queueTicket.aggregate({
      where: { createdAt: { gte: d, lte: end }, waitTimeMinutes: { not: null } },
      _avg: { waitTimeMinutes: true, serviceTimeMinutes: true },
    });

    return {
      total,
      waiting,
      inService,
      completed,
      noShow,
      avgWaitMinutes: avgWait._avg.waitTimeMinutes,
      avgServiceMinutes: avgWait._avg.serviceTimeMinutes,
    };
  }
}
