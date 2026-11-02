import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Wolkite MESOB Portal E2E Integration Suite', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Public API Endpoints', () => {
    it('/api/v1/institutions (GET) - returns list of government providers', () => {
      return request(app.getHttpServer())
        .get('/api/v1/institutions')
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(Array.isArray(res.body.data.data)).toBe(true);
        });
    });

    it('/api/v1/services (GET) - returns public service catalog', () => {
      return request(app.getHttpServer())
        .get('/api/v1/services')
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(Array.isArray(res.body.data.data)).toBe(true);
        });
    });

    it('/api/v1/cms/stats (GET) - returns live center statistics', () => {
      return request(app.getHttpServer())
        .get('/api/v1/cms/stats')
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data).toHaveProperty('institutions');
          expect(res.body.data).toHaveProperty('services');
        });
    });
  });

  describe('Citizen Authentication & Queue', () => {
    it('/api/v1/auth/login (POST) - rejects invalid credentials', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ identifier: 'invalid@citizen.et', password: 'WrongPassword123' })
        .expect(401);
    });

    it('/api/v1/queue/waiting (GET) - retrieves waiting queue list', () => {
      return request(app.getHttpServer())
        .get('/api/v1/queue/waiting')
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
        });
    });
  });
});
