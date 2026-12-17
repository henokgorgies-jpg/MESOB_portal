import { INestApplication, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as request from 'supertest';
import { sanitizeHtml } from '../src/common/utils/html-sanitizer';
import { AuditLogsController } from '../src/common/controllers/audit-logs.controller';
import { AuditService } from '../src/common/services/audit.service';
import { AppointmentsController } from '../src/modules/appointments/appointments.controller';
import { AppointmentsService } from '../src/modules/appointments/appointments.service';
import { CmsController } from '../src/modules/cms/cms.controller';
import { CmsService } from '../src/modules/cms/cms.service';
import { ComplaintsController } from '../src/modules/complaints/complaints.controller';
import { ComplaintsService } from '../src/modules/complaints/complaints.service';
import { IntegrationsService } from '../src/modules/integrations/integrations.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { createControllerTestApp } from './helpers/test-http.helper';

function getNextWeekdayIso(targetUtcDay: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + 1);
  while (d.getUTCDay() !== targetUtcDay) {
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return d.toISOString().slice(0, 10);
}

describe('Appointments, Complaints, CMS Inquiries, AuditLogs & Integrations Integration', () => {
  let app: INestApplication;
  let appointments: any[];
  let complaints: any[];
  let inquiries: any[];

  beforeEach(async () => {
    appointments = [];
    complaints = [
      {
        id: 'cmp-cit-1',
        referenceNumber: 'CMP-20261211-0001',
        citizenProfileId: 'prof-cit-1',
        institutionId: 'inst-land',
        category: 'DELAY',
        subject: 'Permit delay',
        description: 'Delayed processing',
        status: 'SUBMITTED',
        isAnonymous: false,
        resolutionNotes: null,
        createdAt: new Date(),
      },
      {
        id: 'cmp-cit-2',
        referenceNumber: 'CMP-20261211-0002',
        citizenProfileId: 'prof-cit-2',
        institutionId: 'inst-trade',
        category: 'SERVICE_QUALITY',
        subject: 'Counter offline',
        description: 'Other citizen complaint',
        status: 'SUBMITTED',
        isAnonymous: false,
        resolutionNotes: null,
        createdAt: new Date(),
      },
    ];
    inquiries = [];

    const prismaMock: any = {
      citizenProfile: {
        findUnique: jest.fn(async ({ where }: any) => {
          if (where.userId === 'u-cit-1') return { id: 'prof-cit-1', userId: 'u-cit-1' };
          if (where.userId === 'u-cit-2') return { id: 'prof-cit-2', userId: 'u-cit-2' };
          return null;
        }),
      },
      service: {
        findFirst: jest.fn(async ({ where }: any) => {
          if (where.id === 'svc-land-01') {
            return {
              id: 'svc-land-01',
              institutionId: 'inst-land',
              institution: { id: 'inst-land', status: 'ACTIVE', deletedAt: null },
            };
          }
          return null;
        }),
      },
      serviceCounter: {
        findFirst: jest.fn(async () => ({ id: 'mesob-counter-01' })),
      },
      appointmentSlot: {
        findFirst: jest.fn(async () => null),
      },
      appointment: {
        findMany: jest.fn(async ({ where }: any) =>
          appointments.filter((a) => a.citizenProfileId === where.citizenProfileId),
        ),
        count: jest.fn(async ({ where }: any) =>
          appointments.filter((a) => a.citizenProfileId === where.citizenProfileId).length,
        ),
        findFirst: jest.fn(async ({ where }: any) =>
          appointments.find(
            (a) =>
              (!where.id || a.id === where.id) &&
              (!where.citizenProfileId || a.citizenProfileId === where.citizenProfileId) &&
              (!where.serviceId || a.serviceId === where.serviceId) &&
              (!where.appointmentTime || a.appointmentTime === where.appointmentTime),
          ) || null,
        ),
        create: jest.fn(async ({ data }: any) => {
          const row = { id: `apt-${appointments.length + 1}`, ...data };
          appointments.push(row);
          return row;
        }),
        update: jest.fn(async ({ where, data }: any) => {
          const idx = appointments.findIndex((a) => a.id === where.id);
          appointments[idx] = { ...appointments[idx], ...data };
          return appointments[idx];
        }),
      },
      complaint: {
        findMany: jest.fn(async ({ where }: any) =>
          complaints.filter(
            (c) =>
              (!where.citizenProfileId || c.citizenProfileId === where.citizenProfileId) &&
              (where.isAnonymous === undefined || c.isAnonymous === where.isAnonymous),
          ),
        ),
        count: jest.fn(async ({ where }: any) =>
          complaints.filter(
            (c) =>
              (!where.citizenProfileId || c.citizenProfileId === where.citizenProfileId) &&
              (where.isAnonymous === undefined || c.isAnonymous === where.isAnonymous),
          ).length,
        ),
        findUnique: jest.fn(async ({ where }: any) =>
          complaints.find((c) => c.id === where.id) || null,
        ),
        update: jest.fn(async ({ where, data }: any) => {
          const idx = complaints.findIndex((c) => c.id === where.id);
          complaints[idx] = { ...complaints[idx], ...data };
          return complaints[idx];
        }),
      },
      contactInquiry: {
        create: jest.fn(async ({ data }: any) => {
          const row = { id: `inq-${inquiries.length + 1}`, ...data, createdAt: new Date() };
          inquiries.push(row);
          return row;
        }),
        findMany: jest.fn(async () => inquiries),
        count: jest.fn(async () => inquiries.length),
      },
      auditLog: {
        findMany: jest.fn(async () => [
          {
            id: 'aud-1',
            userId: 'u-admin',
            action: 'LOGIN_SUCCESS',
            resource: 'auth',
            resourceId: 'u-admin',
            oldValues: null,
            newValues: null,
            ipAddress: '127.0.0.1',
            createdAt: new Date(),
            user: { id: 'u-admin', email: 'admin@example.test', firstName: 'Admin', lastName: 'User' },
          },
        ]),
        count: jest.fn(async () => 1),
      },
      $transaction: jest.fn(async (arg: any) => (typeof arg === 'function' ? arg(prismaMock) : Promise.all(arg))),
    };

    app = await createControllerTestApp({
      controllers: [
        AppointmentsController,
        ComplaintsController,
        CmsController,
        AuditLogsController,
      ],
      providers: [
        AppointmentsService,
        ComplaintsService,
        CmsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    });
  });

  afterEach(async () => {
    await app.close();
  });

  it('enforces verification, Sunday closure, duplicate conflicts, and ownership on appointments', async () => {
    const unverifiedCitizen = JSON.stringify({
      id: 'u-cit-1',
      roles: ['citizen'],
      emailVerified: false,
      phoneVerified: false,
    });
    const verifiedCitizen1 = JSON.stringify({
      id: 'u-cit-1',
      roles: ['citizen'],
      emailVerified: true,
      phoneVerified: false,
    });
    const verifiedCitizen2 = JSON.stringify({
      id: 'u-cit-2',
      roles: ['citizen'],
      emailVerified: true,
      phoneVerified: false,
    });

    const nextMonday = getNextWeekdayIso(1);
    const nextSunday = getNextWeekdayIso(0);

    // Unverified citizen is rejected
    await request(app.getHttpServer())
      .post('/appointments')
      .set('x-test-user', unverifiedCitizen)
      .send({ serviceId: 'svc-land-01', appointmentDate: nextMonday, appointmentTime: '09:30 AM' })
      .expect(403);

    // Sunday booking is rejected
    await request(app.getHttpServer())
      .post('/appointments')
      .set('x-test-user', verifiedCitizen1)
      .send({ serviceId: 'svc-land-01', appointmentDate: nextSunday, appointmentTime: '09:30 AM' })
      .expect(400);

    // Valid booking creates APT-* record
    const createdRes = await request(app.getHttpServer())
      .post('/appointments')
      .set('x-test-user', verifiedCitizen1)
      .send({ serviceId: 'svc-land-01', appointmentDate: nextMonday, appointmentTime: '09:30 AM' })
      .expect(201);

    const apt = createdRes.body.data;
    expect(apt.referenceNumber).toMatch(/^APT-/);

    // Duplicate booking for same citizen/service/date/time is rejected
    await request(app.getHttpServer())
      .post('/appointments')
      .set('x-test-user', verifiedCitizen1)
      .send({ serviceId: 'svc-land-01', appointmentDate: nextMonday, appointmentTime: '09:30 AM' })
      .expect(409);

    // Other citizen cannot cancel citizen 1 appointment
    await request(app.getHttpServer())
      .put(`/appointments/${apt.id}/cancel`)
      .set('x-test-user', verifiedCitizen2)
      .expect(404);

    // Owning citizen can cancel
    await request(app.getHttpServer())
      .put(`/appointments/${apt.id}/cancel`)
      .set('x-test-user', verifiedCitizen1)
      .expect(200);
  });

  it('scopes GET /complaints/my and enforces complaint status transition rules', async () => {
    const citizen1 = JSON.stringify({ id: 'u-cit-1', roles: ['citizen'] });
    const admin = JSON.stringify({ id: 'u-admin', roles: ['mesob_admin'] });

    const mine = await request(app.getHttpServer())
      .get('/complaints/my')
      .set('x-test-user', citizen1)
      .expect(200);
    expect(mine.body.data.data).toHaveLength(1);
    expect(mine.body.data.data[0].id).toBe('cmp-cit-1');

    // Valid transition SUBMITTED -> UNDER_REVIEW -> CLOSED succeeds
    await request(app.getHttpServer())
      .put('/complaints/cmp-cit-1/status')
      .set('x-test-user', admin)
      .send({ status: 'UNDER_REVIEW', notes: 'Assigned to reviewer' })
      .expect(200);

    await request(app.getHttpServer())
      .put('/complaints/cmp-cit-1/status')
      .set('x-test-user', admin)
      .send({ status: 'CLOSED', notes: 'Resolved and closed' })
      .expect(200);

    // Terminal state CLOSED -> SUBMITTED is rejected
    await request(app.getHttpServer())
      .put('/complaints/cmp-cit-1/status')
      .set('x-test-user', admin)
      .send({ status: 'SUBMITTED' })
      .expect(400);
  });

  it('persists public inquiries and enforces RBAC on audit logs', async () => {
    // Non-whitelisted extra fields are rejected by global ValidationPipe
    await request(app.getHttpServer())
      .post('/cms/inquiries')
      .send({
        name: 'Kebede Lemma',
        contact: '+251911223344',
        subject: 'Service hours inquiry',
        message: 'Are Saturday morning hours open?',
        status: 'CLOSED',
      })
      .expect(400);

    const inqRes = await request(app.getHttpServer())
      .post('/cms/inquiries')
      .send({
        name: 'Kebede Lemma',
        contact: '+251911223344',
        subject: 'Service hours inquiry',
        message: 'Are Saturday morning hours open?',
      })
      .expect(201);

    expect(inqRes.body.data.referenceNumber).toMatch(/^INQ-/);

    // Unauthenticated inquiry listing blocked
    await request(app.getHttpServer()).get('/cms/inquiries').expect(401);

    // Citizen cannot read audit logs; auditor can
    await request(app.getHttpServer())
      .get('/audit-logs')
      .set('x-test-user', JSON.stringify({ id: 'u-cit-1', roles: ['citizen'] }))
      .expect(403);

    const audRes = await request(app.getHttpServer())
      .get('/audit-logs')
      .set('x-test-user', JSON.stringify({ id: 'u-aud', roles: ['auditor'] }))
      .expect(200);
    expect(audRes.body.data.data).toHaveLength(1);
  });

  it('fails closed in IntegrationsService when provider credentials are unconfigured', async () => {
    const configMock = {
      get: jest.fn((key: string) => (key === 'NODE_ENV' ? 'production' : undefined)),
    } as unknown as ConfigService;
    const auditMock = { log: jest.fn().mockResolvedValue(undefined) } as unknown as AuditService;

    const integrations = new IntegrationsService(configMock, auditMock);
    const status = integrations.getAdapterStatus();

    expect(status.smsGateway.connected).toBe(false);
    expect(status.faydaNationalId.mode).toBe('UNCONFIGURED');
    expect(status.telebirr.configured).toBe(false);

    await expect(integrations.sendSms('+251911000000', 'Test')).rejects.toThrow(
      ServiceUnavailableException,
    );
    await expect(integrations.verifyId('123456789012', 'consent-1')).rejects.toThrow(
      ServiceUnavailableException,
    );
    await expect(
      integrations.initiatePayment({
        referenceNumber: 'APP-1',
        amount: 50,
        currency: 'ETB',
        citizenPhone: '+251911000000',
      }),
    ).rejects.toThrow(ServiceUnavailableException);
  });

  it('sanitizes XSS vectors and enforces safe link attributes without ESM dependencies', () => {
    const clean = sanitizeHtml(
      '<p onclick="alert(1)">Hello <strong>World</strong></p>' +
        '<script>alert("xss")</script>' +
        '<svg><onload=alert(1)></svg>' +
        '<a href="javascript:alert(1)" target="_blank">Bad</a>' +
        '<a href="java&#x09;script:alert(1)">TabBad</a>' +
        '<a href="//evil.example.com">ProtoRel</a>' +
        '<a href="https://mesob.et/services" target="_blank" rel="opener">GoodExt</a>' +
        '<a href="/services/1">GoodRel</a>',
    );

    expect(clean).toContain('<p>Hello <strong>World</strong></p>');
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('alert(');
    expect(clean).not.toContain('<svg');
    expect(clean).not.toContain('onclick');
    expect(clean).not.toContain('javascript:');
    expect(clean).not.toContain('//evil.example.com');
    expect(clean).toContain('<a href="https://mesob.et/services" target="_blank" rel="noopener noreferrer">GoodExt</a>');
    expect(clean).toContain('<a href="/services/1">GoodRel</a>');
    expect(sanitizeHtml('<p>Item [removed] safely</p>')).toBe('<p>Item [removed] safely</p>');
    expect(sanitizeHtml('<script>alert(1)')).toBe('');
  });
});
