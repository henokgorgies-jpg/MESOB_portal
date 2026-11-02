import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { FALLBACK_WAITING_QUEUE } from '../../prisma/fallback-data';
import { Server } from 'socket.io';

@Injectable()
export class QueueService {
  private io: Server;

  constructor(private prisma: PrismaService) {}

  setSocketServer(io: Server) {
    this.io = io;
  }

  async issueTicket(dto: {
    serviceId: string;
    visitId?: string;
    priority?: string;
  }) {
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const count = await this.prisma.queueTicket.count({
      where: { createdAt: { gte: new Date(date.setHours(0, 0, 0, 0)) } },
    });
    const ticketNumber = `T${dateStr}-${String(count + 1).padStart(4, '0')}`;

    const ticket = await this.prisma.queueTicket.create({
      data: {
        ticketNumber,
        serviceId: dto.serviceId,
        citizenVisitId: dto.visitId,
        priority: (dto.priority as any) || 'NORMAL',
        status: 'WAITING',
      },
      include: {
        service: { include: { institution: true } },
      },
    });

    this.io?.emit('queue:new_ticket', ticket);
    return ticket;
  }

  async getWaitingList(serviceId?: string, institutionId?: string) {
    try {
      const where: any = { status: 'WAITING' };
      if (serviceId) where.serviceId = serviceId;
      if (institutionId) where.service = { institutionId };

      return await this.prisma.queueTicket.findMany({
        where,
        include: { service: true, counter: true },
        orderBy: [
          { priority: 'asc' },
          { createdAt: 'asc' },
        ],
      });
    } catch {
      return FALLBACK_WAITING_QUEUE;
    }
  }

  async callNext(counterId: string, officerId: string) {
    const ticket = await this.prisma.queueTicket.findFirst({
      where: { status: 'WAITING' },
      orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
    });
    if (!ticket) return null;

    const updated = await this.prisma.queueTicket.update({
      where: { id: ticket.id },
      data: {
        status: 'CALLED',
        counterId,
        calledAt: new Date(),
        events: { create: { eventType: 'CALLED', performedById: officerId } },
      },
      include: { service: true, counter: true },
    });

    this.io?.emit('queue:called', updated);
    this.io?.to(`counter:${counterId}`).emit('queue:serve', updated);
    return updated;
  }

  async startService(ticketId: string, officerId: string) {
    const ticket = await this.prisma.queueTicket.update({
      where: { id: ticketId },
      data: {
        status: 'IN_SERVICE',
        serviceStartAt: new Date(),
        events: { create: { eventType: 'START', performedById: officerId } },
      },
    });
    this.io?.emit('queue:updated', ticket);
    return ticket;
  }

  async completeService(ticketId: string, officerId: string) {
    const ticket = await this.prisma.queueTicket.findUnique({ where: { id: ticketId } });
    const now = new Date();
    const serviceTime = ticket.serviceStartAt
      ? Math.round((now.getTime() - ticket.serviceStartAt.getTime()) / 60000)
      : null;
    const waitTime = ticket.calledAt
      ? Math.round((ticket.calledAt.getTime() - ticket.createdAt.getTime()) / 60000)
      : null;

    const updated = await this.prisma.queueTicket.update({
      where: { id: ticketId },
      data: {
        status: 'COMPLETED',
        serviceEndAt: now,
        waitTimeMinutes: waitTime,
        serviceTimeMinutes: serviceTime,
        events: { create: { eventType: 'COMPLETE', performedById: officerId } },
      },
    });
    this.io?.emit('queue:completed', updated);
    return updated;
  }

  async noShow(ticketId: string, officerId: string) {
    const updated = await this.prisma.queueTicket.update({
      where: { id: ticketId },
      data: {
        status: 'NO_SHOW',
        noShowAt: new Date(),
        events: { create: { eventType: 'NO_SHOW', performedById: officerId } },
      },
    });
    this.io?.emit('queue:updated', updated);
    return updated;
  }

  async getDailyStats(date?: string) {
    const d = date ? new Date(date) : new Date();
    d.setHours(0, 0, 0, 0);
    const end = new Date(d);
    end.setHours(23, 59, 59, 999);

    const [total, waiting, inService, completed, noShow] = await this.prisma.$transaction([
      this.prisma.queueTicket.count({ where: { createdAt: { gte: d, lte: end } } }),
      this.prisma.queueTicket.count({ where: { createdAt: { gte: d, lte: end }, status: 'WAITING' } }),
      this.prisma.queueTicket.count({ where: { createdAt: { gte: d, lte: end }, status: 'IN_SERVICE' } }),
      this.prisma.queueTicket.count({ where: { createdAt: { gte: d, lte: end }, status: 'COMPLETED' } }),
      this.prisma.queueTicket.count({ where: { createdAt: { gte: d, lte: end }, status: 'NO_SHOW' } }),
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
