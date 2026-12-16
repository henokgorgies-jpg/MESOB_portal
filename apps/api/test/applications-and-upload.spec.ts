import { INestApplication } from '@nestjs/common';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import * as request from 'supertest';
import { ApplicationsController } from '../src/modules/applications/applications.controller';
import { ApplicationsService } from '../src/modules/applications/applications.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { createControllerTestApp } from './helpers/test-http.helper';

describe('Applications Review, Ownership/Institution IDOR & Secure Document Upload', () => {
  let app: INestApplication;
  let tmpUploadDir: string;
  let documents: any[];
  let applications: any[];

  beforeEach(async () => {
    tmpUploadDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mesob-upload-test-'));
    process.env.UPLOAD_STORAGE_DIR = tmpUploadDir;

    documents = [];
    applications = [
      {
        id: 'app-land-draft',
        referenceNumber: 'MESOB-20261211-0001',
        citizenProfileId: 'prof-cit-1',
        serviceId: 'svc-land-01',
        status: 'DRAFT',
        service: { id: 'svc-land-01', institutionId: 'inst-land', nameEn: 'Land Title', nameAm: 'መሬት' },
        citizenProfile: {
          id: 'prof-cit-1',
          userId: 'u-cit-1',
          user: { id: 'u-cit-1', firstName: 'Abebe', lastName: 'Bikila' },
        },
        fieldValues: [],
        documents: [],
        statusHistory: [],
        assignments: [],
      },
    ];

    const prismaMock: any = {
      citizenProfile: {
        findUnique: jest.fn(async ({ where }: any) => {
          if (where.userId === 'u-cit-1') return { id: 'prof-cit-1', userId: 'u-cit-1' };
          if (where.userId === 'u-cit-2') return { id: 'prof-cit-2', userId: 'u-cit-2' };
          return null;
        }),
      },
      application: {
        findFirst: jest.fn(async ({ where }: any) =>
          applications.find(
            (a) =>
              a.id === where.id &&
              (!where.citizenProfileId || a.citizenProfileId === where.citizenProfileId),
          ) || null,
        ),
        findUnique: jest.fn(async ({ where }: any) =>
          applications.find((a) => a.id === where.id) || null,
        ),
        update: jest.fn(async ({ where, data }: any) => {
          const idx = applications.findIndex((a) => a.id === where.id);
          applications[idx] = { ...applications[idx], ...data };
          return applications[idx];
        }),
      },
      applicationDocument: {
        count: jest.fn(async ({ where }: any) =>
          documents.filter((d) => d.applicationId === where.applicationId).length,
        ),
        create: jest.fn(async ({ data }: any) => {
          documents.push(data);
          return data;
        }),
        findFirst: jest.fn(async ({ where }: any) => {
          const doc = documents.find(
            (d) => d.id === where.id && d.applicationId === where.applicationId,
          );
          if (!doc) return null;
          return {
            ...doc,
            application: applications.find((a) => a.id === doc.applicationId),
          };
        }),
        delete: jest.fn(async ({ where }: any) => {
          documents = documents.filter((d) => d.id !== where.id);
          return { id: where.id };
        }),
      },
      applicationStatusHistory: {
        create: jest.fn(async ({ data }: any) => data),
      },
      $transaction: jest.fn(async (arg: any) => (typeof arg === 'function' ? arg(prismaMock) : Promise.all(arg))),
    };

    app = await createControllerTestApp({
      controllers: [ApplicationsController],
      providers: [ApplicationsService, { provide: PrismaService, useValue: prismaMock }],
    });
  });

  afterEach(async () => {
    delete process.env.UPLOAD_STORAGE_DIR;
    await app.close();
    fs.rmSync(tmpUploadDir, { recursive: true, force: true });
  });

  it('validates magic bytes, rejects spoofed HTML disguised as PDF, and stores verified PDF outside webroot', async () => {
    const citizenHeader = JSON.stringify({ id: 'u-cit-1', roles: ['citizen'] });

    // Spoofed HTML with .pdf extension must fail magic-byte validation
    await request(app.getHttpServer())
      .post('/applications/app-land-draft/documents')
      .set('x-test-user', citizenHeader)
      .attach('file', Buffer.from('<html><script>alert(1)</script></html>'), {
        filename: 'evil.pdf',
        contentType: 'application/pdf',
      })
      .expect(400);

    // Genuine PDF header passes
    const validPdf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF\n');
    const uploadRes = await request(app.getHttpServer())
      .post('/applications/app-land-draft/documents')
      .set('x-test-user', citizenHeader)
      .field('documentType', 'NATIONAL_ID')
      .attach('file', validPdf, {
        filename: '../../etc/id-card.pdf',
        contentType: 'application/pdf',
      })
      .expect(201);

    const doc = uploadRes.body.data;
    expect(doc.mimeType).toBe('application/pdf');
    expect(doc.fileName).toBe('id-card.pdf');
    expect(doc.fileUrl).toBe(`/api/v1/applications/app-land-draft/documents/${doc.id}`);

    // Verify stored inside tmp private upload directory, never under web public
    const storedFile = path.join(tmpUploadDir, 'applications', 'app-land-draft', `${doc.id}.pdf`);
    expect(fs.existsSync(storedFile)).toBe(true);

    // Other citizen cannot download (IDOR check)
    await request(app.getHttpServer())
      .get(`/applications/app-land-draft/documents/${doc.id}`)
      .set('x-test-user', JSON.stringify({ id: 'u-cit-2', roles: ['citizen'] }))
      .expect(403);

    // Staff in another institution cannot download (cross-tenant isolation check)
    await request(app.getHttpServer())
      .get(`/applications/app-land-draft/documents/${doc.id}`)
      .set(
        'x-test-user',
        JSON.stringify({ id: 'u-off-trade', roles: ['service_officer'], institutionIds: ['inst-trade'] }),
      )
      .expect(403);

    // Owning citizen or assigned institution officer can download with strict headers
    const downloadRes = await request(app.getHttpServer())
      .get(`/applications/app-land-draft/documents/${doc.id}`)
      .set(
        'x-test-user',
        JSON.stringify({ id: 'u-off-land', roles: ['service_officer'], institutionIds: ['inst-land'] }),
      )
      .expect(200);

    expect(downloadRes.headers['x-content-type-options']).toBe('nosniff');
    expect(downloadRes.headers['cache-control']).toBe('private, no-store');
    expect(downloadRes.headers['content-disposition']).toContain('attachment;');
  });

  it('enforces institution isolation on staff detail view GET /applications/:id', async () => {
    await request(app.getHttpServer())
      .get('/applications/app-land-draft')
      .set(
        'x-test-user',
        JSON.stringify({ id: 'u-off-trade', roles: ['service_officer'], institutionIds: ['inst-trade'] }),
      )
      .expect(403);

    const allowedRes = await request(app.getHttpServer())
      .get('/applications/app-land-draft')
      .set(
        'x-test-user',
        JSON.stringify({ id: 'u-off-land', roles: ['service_officer'], institutionIds: ['inst-land'] }),
      )
      .expect(200);

    expect(allowedRes.body.data.referenceNumber).toBe('MESOB-20261211-0001');
  });

  it('routes private storage operations through Supabase private object endpoints when UPLOAD_STORAGE_DRIVER=supabase', async () => {
    const {
      writeStoredDocument,
      readStoredDocumentBuffer,
      deleteStoredDocumentIfExists,
    } = await import('../src/common/utils/file-upload.util');

    const prevDriver = process.env.UPLOAD_STORAGE_DRIVER;
    const prevUrl = process.env.SUPABASE_URL;
    const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const prevBucket = process.env.SUPABASE_STORAGE_BUCKET;
    const originalFetch = global.fetch;

    try {
      process.env.UPLOAD_STORAGE_DRIVER = 'supabase';
      delete process.env.SUPABASE_STORAGE_BUCKET;
      delete process.env.SUPABASE_URL;
      delete process.env.SUPABASE_SERVICE_ROLE_KEY;

      await expect(
        writeStoredDocument(
          'app-1',
          {
            docId: 'doc-1',
            safeOriginalName: 'id.pdf',
            canonicalExt: '.pdf',
            canonicalMime: 'application/pdf',
            fileSize: 4,
          },
          Buffer.from('%PDF'),
        ),
      ).rejects.toThrow('SUPABASE_STORAGE_BUCKET must be explicitly configured');

      process.env.SUPABASE_STORAGE_BUCKET = 'mesob-staging-private-uploads';

      await expect(
        writeStoredDocument(
          'app-1',
          {
            docId: 'doc-1',
            safeOriginalName: 'id.pdf',
            canonicalExt: '.pdf',
            canonicalMime: 'application/pdf',
            fileSize: 4,
          },
          Buffer.from('%PDF'),
        ),
      ).rejects.toThrow('Private Supabase object storage is not configured');

      process.env.SUPABASE_URL = 'https://example.supabase.co';
      process.env.SUPABASE_SERVICE_ROLE_KEY = 'synthetic-service-role-key';
      process.env.SUPABASE_STORAGE_BUCKET = 'mesob-private-uploads';

      const calls: Array<{ url: string; method?: string }> = [];
      global.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        calls.push({ url: String(input), method: init?.method });
        if (init?.method === 'GET') {
          return new Response(Buffer.from('%PDF-1.4'), { status: 200 });
        }
        return new Response(JSON.stringify({ Key: 'ok' }), { status: 200 });
      }) as typeof fetch;

      const key = await writeStoredDocument(
        'app-1',
        {
          docId: 'doc-1',
          safeOriginalName: 'id.pdf',
          canonicalExt: '.pdf',
          canonicalMime: 'application/pdf',
          fileSize: 8,
        },
        Buffer.from('%PDF-1.4'),
      );
      expect(key).toBe('mesob-private-uploads/applications/app-1/doc-1.pdf');

      const downloaded = await readStoredDocumentBuffer('app-1', 'doc-1', 'application/pdf');
      expect(downloaded.toString()).toBe('%PDF-1.4');

      await deleteStoredDocumentIfExists('app-1', 'doc-1', 'application/pdf');

      expect(calls).toEqual([
        { url: 'https://example.supabase.co/storage/v1/object/mesob-private-uploads/applications/app-1/doc-1.pdf', method: 'POST' },
        { url: 'https://example.supabase.co/storage/v1/object/authenticated/mesob-private-uploads/applications/app-1/doc-1.pdf', method: 'GET' },
        { url: 'https://example.supabase.co/storage/v1/object/mesob-private-uploads/applications/app-1/doc-1.pdf', method: 'DELETE' },
      ]);
    } finally {
      global.fetch = originalFetch;
      if (prevDriver === undefined) delete process.env.UPLOAD_STORAGE_DRIVER;
      else process.env.UPLOAD_STORAGE_DRIVER = prevDriver;
      if (prevUrl === undefined) delete process.env.SUPABASE_URL;
      else process.env.SUPABASE_URL = prevUrl;
      if (prevKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
      else process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
      if (prevBucket === undefined) delete process.env.SUPABASE_STORAGE_BUCKET;
      else process.env.SUPABASE_STORAGE_BUCKET = prevBucket;
    }
  });
});
