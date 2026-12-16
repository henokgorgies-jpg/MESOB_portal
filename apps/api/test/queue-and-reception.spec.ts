import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { QueueController } from '../src/modules/queue/queue.controller';
import { QueueService } from '../src/modules/queue/queue.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { createControllerTestApp } from './helpers/test-http.helper';

describe('Queue & Reception Desk Integration (HTTP + Concurrency)', () => {
  let app: INestApplication;
  let counters: any[];
  let tickets: any[];
  let queueEvents: any[];

  const createPrismaMock = () => {
    const prisma: any = {
      service: {
        findFirst: jest.fn(async ({ where }: any) => {
          if (where.id === 'svc-land-01' && where.status === 'ACTIVE') {
            return { id: 'svc-land-01', institutionId: 'inst-land' };
          }
          return null;
        }),
      },
      institution: {
        findFirst: jest.fn(async ({ where }: any) =>
          where.id === 'inst-land' ? { id: 'inst-land' } : null,
        ),
      },
      serviceCounter: {
        findMany: jest.fn(async ({ where }: any) =>
          counters.filter((c) => {
            if (where.isActive !== undefined && c.isActive !== where.isActive) return false;
            if (where.status && c.status !== where.status) return false;
            if (where.institutionId?.in && !where.institutionId.in.includes(c.institutionId)) {
              return false;
            }
            if (where.institutionId && typeof where.institutionId === 'string' && c.institutionId !== where.institutionId) {
              return false;
            }
            return true;
          }),
        ),
        findUnique: jest.fn(async ({ where }: any) =>
          counters.find((c) => c.id === where.id) || null,
        ),
        findFirst: jest.fn(async ({ where }: any) =>
          counters.find(
            (c) =>
              (!where.institutionId || c.institutionId === where.institutionId) &&
              (!where.number || c.number === where.number) &&
              (where.isActive === undefined || c.isActive === where.isActive) &&
              (!where.status || c.status === where.status),
          ) || null,
        ),
        create: jest.fn(async ({ data }: any) => {
          const row = {
            id: `mesob-counter-${counters.length + 1}`,
            ...data,
            institution: { id: data.institutionId, nameAm: 'Land', nameEn: 'Land', acronym: 'LMD' },
          };
          counters.push(row);
          return row;
        }),
        update: jest.fn(async ({ where, data }: any) => {
          const idx = counters.findIndex((c) => c.id === where.id);
          counters[idx] = { ...counters[idx], ...data };
          return counters[idx];
        }),
      },
      queueTicket: {
        findMany: jest.fn(async ({ where, select }: any) => {
          const filtered = tickets.filter((t) => {
            if (where?.status?.in && !where.status.in.includes(t.status)) return false;
            if (typeof where?.status === 'string' && t.status !== where.status) return false;
            if (where?.service?.institutionId && t.service.institutionId !== where.service.institutionId) {
              return false;
            }
            return true;
          });
          if (!select) return filtered;
          return filtered.map((t) => {
            const out: any = {};
            for (const key of Object.keys(select)) {
              if (select[key]) out[key] = t[key];
            }
            return out;
          });
        }),
        findFirst: jest.fn(async ({ where }: any) =>
          tickets.find(
            (t) =>
              t.status === where.status &&
              (!where.service?.institutionId || t.service.institutionId === where.service.institutionId),
          ) || null,
        ),
        findUnique: jest.fn(async ({ where }: any) =>
          tickets.find((t) => t.id === where.id) || null,
        ),
        updateMany: jest.fn(async ({ where, data }: any) => {
          const target = tickets.find((t) => t.id === where.id && t.status === where.status);
          if (!target) return { count: 0 };
          Object.assign(target, data, {
            counter: counters.find((c) => c.id === data.counterId) || null,
          });
          return { count: 1 };
        }),
        count: jest.fn(async ({ where }: any) =>
          tickets.filter(
            (t) =>
              (!where?.status || t.status === where.status) &&
              (!where?.service?.institutionId || t.service.institutionId === where.service.institutionId),
          ).length,
        ),
        aggregate: jest.fn(async () => ({ _avg: { waitTimeMinutes: 7 } })),
      },
      queueEvent: {
        create: jest.fn(async ({ data }: any) => {
          const ev = { id: `ev-${queueEvents.length + 1}`, ...data };
          queueEvents.push(ev);
          return ev;
        }),
      },
      $transaction: jest.fn(async (arg: any) => {
        if (typeof arg === 'function') {
          return arg(prisma);
        }
        return Promise.all(arg);
      }),
    };
    return prisma;
  };

  beforeEach(async () => {
    counters = [
      {
        id: 'mesob-counter-01',
        number: 'Counter 01',
        nameAm: 'መስኮት 01',
        nameEn: 'Counter 01 — Land',
        institutionId: 'inst-land',
        status: 'ACTIVE',
        isActive: true,
        institution: { id: 'inst-land', nameAm: 'መሬት', nameEn: 'Land Directorate', acronym: 'LMD' },
      },
      {
        id: 'mesob-counter-02',
        number: 'Counter 02',
        nameAm: 'መስኮት 02',
        nameEn: 'Counter 02 — Trade',
        institutionId: 'inst-trade',
        status: 'ACTIVE',
        isActive: true,
        institution: { id: 'inst-trade', nameAm: 'ንግድ', nameEn: 'Trade Office', acronym: 'TRD' },
      },
    ];
    tickets = [
      {
        id: 'tkt-01',
        ticketNumber: 'T20261211-0001',
        priority: 'NORMAL',
        status: 'WAITING',
        calledAt: null,
        serviceStartAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        service: {
          id: 'svc-land-01',
          code: 'LND-01',
          nameAm: 'ይዞታ ማረጋገጫ',
          nameEn: 'Land Title Verification',
          institutionId: 'inst-land',
          institution: { id: 'inst-land', nameAm: 'መሬት', nameEn: 'Land Directorate' },
        },
        counter: null,
        visitorName: 'Confidential Name',
        visitorPhone: '+251900000001',
      },
    ];
    queueEvents = [];

    app = await createControllerTestApp({
      controllers: [QueueController],
      providers: [QueueService, { provide: PrismaService, useValue: createPrismaMock() }],
    });
  });

  afterEach(async () => {
    await app.close();
  });

  it('scopes GET /queue/counters to the officer institution and blocks citizens', async () => {
    await request(app.getHttpServer())
      .get('/queue/counters')
      .set('x-test-user', JSON.stringify({ id: 'u-cit', roles: ['citizen'] }))
      .expect(403);

    const res = await request(app.getHttpServer())
      .get('/queue/counters')
      .set(
        'x-test-user',
        JSON.stringify({
          id: 'u-off-land',
          roles: ['queue_officer'],
          institutionIds: ['inst-land'],
        }),
      )
      .expect(200);

    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].id).toBe('mesob-counter-01');
  });

  it('prevents cross-institution call-next and handles concurrent double-call atomically', async () => {
    const landOfficer = JSON.stringify({
      id: 'u-off-land',
      roles: ['queue_officer'],
      institutionIds: ['inst-land'],
    });

    // Cross-institution counter invocation is blocked
    await request(app.getHttpServer())
      .post('/queue/call-next/mesob-counter-02')
      .set('x-test-user', landOfficer)
      .expect(403);

    // Unknown/hardcoded non-DB counter label returns 404
    await request(app.getHttpServer())
      .post('/queue/call-next/Counter%2001')
      .set('x-test-user', landOfficer)
      .expect(404);

    // Concurrent calls for the single waiting ticket: exactly one succeeds, second receives null
    const [callA, callB] = await Promise.all([
      request(app.getHttpServer()).post('/queue/call-next/mesob-counter-01').set('x-test-user', landOfficer),
      request(app.getHttpServer()).post('/queue/call-next/mesob-counter-01').set('x-test-user', landOfficer),
    ]);

    expect(callA.status).toBe(201);
    expect(callB.status).toBe(201);
    const winners = [callA.body.data, callB.body.data].filter(Boolean);
    expect(winners).toHaveLength(1);
    expect(winners[0].ticketNumber).toBe('T20261211-0001');
    expect(winners[0].status).toBe('CALLED');
  });

  it('returns redacted public display board snapshot with zero citizen PII', async () => {
    // First call ticket so it appears in activeCalls
    await request(app.getHttpServer())
      .post('/queue/call-next/mesob-counter-01')
      .set(
        'x-test-user',
        JSON.stringify({
          id: 'u-off-land',
          roles: ['queue_officer'],
          institutionIds: ['inst-land'],
        }),
      )
      .expect(201);

    const res = await request(app.getHttpServer()).get('/queue/display').expect(200);
    const serialized = JSON.stringify(res.body.data);
    expect(res.body.data.activeCalls).toHaveLength(1);
    expect(res.body.data.activeCalls[0].ticketNumber).toBe('T20261211-0001');
    expect(res.body.data.counters).toHaveLength(2);
    expect(serialized).not.toContain('Confidential Name');
    expect(serialized).not.toContain('+251900000001');
  });
});
