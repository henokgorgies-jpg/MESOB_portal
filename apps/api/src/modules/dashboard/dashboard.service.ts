import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getOverview(institutionId?: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const serviceFilter: Prisma.QueueTicketWhereInput = institutionId
      ? { service: { institutionId } }
      : {};

    const [
      todayTickets,
      activeQueues,
      totalApplications,
      pendingApplications,
      completedApplications,
      activeInstitutions,
      complaintsOpen,
      avgWait,
    ] = await this.prisma.$transaction([
      this.prisma.queueTicket.count({
        where: { createdAt: { gte: today }, ...serviceFilter },
      }),
      this.prisma.queueTicket.count({
        where: { status: { in: ['WAITING', 'CALLED', 'IN_SERVICE'] }, ...serviceFilter },
      }),
      this.prisma.application.count({
        where: institutionId ? { service: { institutionId } } : {},
      }),
      this.prisma.application.count({
        where: {
          status: { in: ['SUBMITTED', 'UNDER_REVIEW'] },
          ...(institutionId ? { service: { institutionId } } : {}),
        },
      }),
      this.prisma.application.count({
        where: {
          status: 'COMPLETED',
          ...(institutionId ? { service: { institutionId } } : {}),
        },
      }),
      this.prisma.institution.count({
        where: {
          status: 'ACTIVE',
          deletedAt: null,
          ...(institutionId ? { id: institutionId } : {}),
        },
      }),
      this.prisma.complaint.count({
        where: {
          status: { in: ['SUBMITTED', 'UNDER_REVIEW', 'IN_PROGRESS'] },
          ...(institutionId ? { institutionId } : {}),
        },
      }),
      this.prisma.queueTicket.aggregate({
        where: {
          createdAt: { gte: today },
          waitTimeMinutes: { not: null },
          ...serviceFilter,
        },
        _avg: { waitTimeMinutes: true, serviceTimeMinutes: true },
      }),
    ]);

    return {
      todayTickets,
      activeQueues,
      totalApplications,
      pendingApplications,
      completedApplications,
      activeInstitutions,
      complaintsOpen,
      avgWaitMinutes: Math.round(avgWait._avg.waitTimeMinutes || 0),
      avgServiceMinutes: Math.round(avgWait._avg.serviceTimeMinutes || 0),
    };
  }

  async getWeeklyTrend(institutionId?: string) {
    const serviceFilter: Prisma.QueueTicketWhereInput = institutionId
      ? { service: { institutionId } }
      : {};

    const days: Array<{ date: string; tickets: number; completed: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      d.setHours(0, 0, 0, 0);
      const end = new Date(d);
      end.setHours(23, 59, 59, 999);

      const [tickets, completed] = await this.prisma.$transaction([
        this.prisma.queueTicket.count({
          where: { createdAt: { gte: d, lte: end }, ...serviceFilter },
        }),
        this.prisma.queueTicket.count({
          where: {
            createdAt: { gte: d, lte: end },
            status: 'COMPLETED',
            ...serviceFilter,
          },
        }),
      ]);
      days.push({
        date: d.toISOString().slice(0, 10),
        tickets,
        completed,
      });
    }
    return days;
  }

  async getInstitutionPerformance(institutionId?: string) {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const institutions = await this.prisma.institution.findMany({
      where: {
        status: 'ACTIVE',
        deletedAt: null,
        ...(institutionId ? { id: institutionId } : {}),
      },
      include: {
        services: {
          include: {
            queueTickets: {
              where: { createdAt: { gte: thirtyDaysAgo } },
            },
          },
        },
        complaints: {
          where: { createdAt: { gte: thirtyDaysAgo } },
        },
      },
    });

    return institutions.map((inst) => {
      const allTickets = inst.services.flatMap((s) => s.queueTickets);
      const completedTickets = allTickets.filter((t) => t.status === 'COMPLETED');
      const avgWait =
        completedTickets.length > 0
          ? completedTickets.reduce((acc, t) => acc + (t.waitTimeMinutes || 0), 0) /
            completedTickets.length
          : 0;

      return {
        id: inst.id,
        nameEn: inst.nameEn,
        nameAm: inst.nameAm,
        totalServiced: allTickets.length,
        completed: completedTickets.length,
        completionRate:
          allTickets.length > 0
            ? Math.round((completedTickets.length / allTickets.length) * 100)
            : 0,
        avgWaitMinutes: Math.round(avgWait),
        complaints: inst.complaints.length,
      };
    });
  }

  async getServiceStats(institutionId?: string) {
    return this.prisma.service.findMany({
      where: {
        status: 'ACTIVE',
        deletedAt: null,
        ...(institutionId ? { institutionId } : {}),
      },
      include: {
        _count: { select: { queueTickets: true, applications: true } },
        category: true,
        institution: { select: { nameEn: true, nameAm: true } },
      },
      orderBy: { queueTickets: { _count: 'desc' } },
      take: 10,
    });
  }
}
