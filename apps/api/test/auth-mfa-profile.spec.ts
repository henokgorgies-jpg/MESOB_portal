import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as speakeasy from 'speakeasy';
import * as request from 'supertest';
import { AuthController } from '../src/modules/auth/auth.controller';
import { AuthService } from '../src/modules/auth/auth.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { createControllerTestApp } from './helpers/test-http.helper';

describe('Auth Profile, Password Change, TOTP MFA, Forgot-Password Fail-Closed & RLS Schema Coverage', () => {
  let app: INestApplication;
  let users: any[];
  let refreshTokens: any[];
  let otpCodes: any[];
  let jwtSecret = 'test-unit-only-jwt-secret-not-for-prod-1234567890';
  let refreshSecret = 'test-unit-only-refresh-secret-not-for-prod-1234';

  beforeEach(async () => {
    const hash = await bcrypt.hash('OldPass#2026!', 10);
    users = [
      {
        id: 'u-1',
        email: 'citizen@example.test',
        phone: '+251911223344',
        passwordHash: hash,
        firstName: 'Hanna',
        lastName: 'Tesfaye',
        middleName: null,
        gender: null,
        preferredLanguage: 'am',
        status: 'ACTIVE',
        deletedAt: null,
        emailVerified: true,
        phoneVerified: true,
        mfaEnabled: false,
        mfaSecret: null,
        loginAttempts: 0,
        lockedUntil: null,
        userRoles: [{ role: { name: 'citizen' } }],
        institutionUsers: [],
        citizenProfile: null,
      },
    ];
    refreshTokens = [
      { id: 'rt-active-1', userId: 'u-1', revokedAt: null, expiresAt: new Date(Date.now() + 60000) },
    ];
    otpCodes = [];

    const prismaMock: any = {
      user: {
        findFirst: jest.fn(async ({ where }: any) => {
          const ors = where?.OR || [];
          const val = ors[0]?.email || ors[1]?.phone;
          return users.find((u) => (u.email === val || u.phone === val) && u.deletedAt === null) || null;
        }),
        findUnique: jest.fn(async ({ where }: any) => users.find((u) => u.id === where.id) || null),
        update: jest.fn(async ({ where, data }: any) => {
          const idx = users.findIndex((u) => u.id === where.id);
          users[idx] = { ...users[idx], ...data };
          return users[idx];
        }),
      },
      citizenProfile: {
        upsert: jest.fn(async ({ where, create, update }: any) => {
          const idx = users.findIndex((u) => u.id === where.userId);
          const next = { id: 'prof-1', userId: where.userId, ...create, ...update };
          users[idx].citizenProfile = next;
          return next;
        }),
      },
      otpCode: {
        create: jest.fn(async ({ data }: any) => {
          const row = { id: `otp-${otpCodes.length + 1}`, usedAt: null, createdAt: new Date(), ...data };
          otpCodes.push(row);
          return row;
        }),
        findFirst: jest.fn(async ({ where }: any) =>
          [...otpCodes]
            .reverse()
            .find(
              (o) =>
                o.userId === where.userId &&
                o.type === where.type &&
                o.usedAt === null &&
                o.expiresAt > new Date(),
            ) || null,
        ),
        update: jest.fn(async ({ where, data }: any) => {
          const idx = otpCodes.findIndex((o) => o.id === where.id);
          otpCodes[idx] = { ...otpCodes[idx], ...data };
          return otpCodes[idx];
        }),
        updateMany: jest.fn(async ({ where, data }: any) => {
          let count = 0;
          for (const o of otpCodes) {
            if (o.userId === where.userId && o.type === where.type && o.usedAt === null) {
              o.usedAt = data.usedAt;
              count++;
            }
          }
          return { count };
        }),
      },
      refreshToken: {
        create: jest.fn(async ({ data }: any) => {
          const row = { id: `rt-${refreshTokens.length + 1}`, ...data, revokedAt: null };
          refreshTokens.push(row);
          return row;
        }),
        updateMany: jest.fn(async ({ where, data }: any) => {
          let count = 0;
          for (const rt of refreshTokens) {
            if (rt.userId === where.userId && rt.revokedAt === null) {
              rt.revokedAt = data.revokedAt;
              count++;
            }
          }
          return { count };
        }),
      },
      $transaction: jest.fn(async (arg: any) => (typeof arg === 'function' ? arg(prismaMock) : Promise.all(arg))),
    };

    const configMock = {
      get: jest.fn((key: string, def?: any) => {
        if (key === 'JWT_SECRET') return jwtSecret;
        if (key === 'JWT_REFRESH_SECRET') return refreshSecret;
        if (key === 'NODE_ENV') return 'production';
        return def;
      }),
      getOrThrow: jest.fn((key: string) => {
        if (key === 'JWT_SECRET') return jwtSecret;
        if (key === 'JWT_REFRESH_SECRET') return refreshSecret;
        throw new Error(`Missing config ${key}`);
      }),
    };

    app = await createControllerTestApp({
      controllers: [AuthController],
      providers: [
        AuthService,
        { provide: JwtService, useValue: new JwtService() },
        { provide: ConfigService, useValue: configMock },
        { provide: PrismaService, useValue: prismaMock },
      ],
    });
  });

  afterEach(async () => {
    await app.close();
  });

  it('encrypts MFA secret at rest, triggers login challenge once enabled, and verifies TOTP', async () => {
    const userHeader = JSON.stringify({ id: 'u-1', roles: ['citizen'] });

    // Before MFA is enabled, login yields tokens directly (preserves TC-AUTH-08 behavior)
    const directLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ identifier: 'citizen@example.test', password: 'OldPass#2026!' })
      .expect(200);
    expect(directLogin.body.data.accessToken).toBeDefined();

    // Setup MFA
    const setupRes = await request(app.getHttpServer())
      .post('/auth/mfa/setup')
      .set('x-test-user', userHeader)
      .expect(200);
    const { manualEntryKey, qrCodeDataUrl } = setupRes.body.data;
    expect(qrCodeDataUrl).toContain('data:image/png;base64,');
    // Stored DB secret must be AES-256-GCM encrypted, never plaintext base32
    expect(users[0].mfaSecret).toMatch(/^enc:v1:/);
    expect(users[0].mfaSecret).not.toContain(manualEntryKey);

    // Enable MFA with real TOTP code
    const totpCode = speakeasy.totp({ secret: manualEntryKey, encoding: 'base32' });
    await request(app.getHttpServer())
      .post('/auth/mfa/enable')
      .set('x-test-user', userHeader)
      .send({ code: totpCode })
      .expect(200);

    // Subsequent login returns MFA challenge instead of issuing session tokens
    const challengeRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ identifier: 'citizen@example.test', password: 'OldPass#2026!' })
      .expect(200);
    expect(challengeRes.body.data.mfaRequired).toBe(true);
    expect(challengeRes.body.data.accessToken).toBeUndefined();

    // Complete MFA login with challenge token + TOTP
    const verifyRes = await request(app.getHttpServer())
      .post('/auth/mfa/verify')
      .send({
        challengeToken: challengeRes.body.data.mfaChallengeToken,
        code: speakeasy.totp({ secret: manualEntryKey, encoding: 'base32' }),
      })
      .expect(200);
    expect(verifyRes.body.data.accessToken).toBeDefined();
  });

  it('changes password cleanly, revokes active sessions, and fails closed on unconfigured password reset', async () => {
    const userHeader = JSON.stringify({ id: 'u-1', roles: ['citizen'] });

    await request(app.getHttpServer())
      .post('/auth/change-password')
      .set('x-test-user', userHeader)
      .send({ currentPassword: 'WrongPassword1', newPassword: 'NewPass#2026!' })
      .expect(401);

    await request(app.getHttpServer())
      .post('/auth/change-password')
      .set('x-test-user', userHeader)
      .send({ currentPassword: 'OldPass#2026!', newPassword: 'NewPass#2026!' })
      .expect(200);

    // All existing refresh tokens are revoked
    expect(refreshTokens.every((rt) => rt.revokedAt !== null)).toBe(true);

    // Forgot-password rejects unrecognized `{ email }` with 400 and fails closed with 503 on `{ identifier }` when SMS gateway is unconfigured
    await request(app.getHttpServer())
      .post('/auth/forgot-password')
      .send({ email: 'citizen@example.test' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/auth/forgot-password')
      .send({ identifier: 'citizen@example.test' })
      .expect(503);
  });

  it('preserves MFA enrollment during password reset and clears auth cookies on logout', async () => {
    const userHeader = JSON.stringify({ id: 'u-1', roles: ['citizen'] });

    // Enable MFA on user
    const setupRes = await request(app.getHttpServer())
      .post('/auth/mfa/setup')
      .set('x-test-user', userHeader)
      .expect(200);
    const code = speakeasy.totp({ secret: setupRes.body.data.manualEntryKey, encoding: 'base32' });
    await request(app.getHttpServer())
      .post('/auth/mfa/enable')
      .set('x-test-user', userHeader)
      .send({ code })
      .expect(200);

    // Seed an active password-reset OTP hash and complete resetPassword
    const crypto = await import('node:crypto');
    const otpPlain = '654321';
    otpCodes.push({
      id: 'otp-reset-1',
      userId: 'u-1',
      type: 'PASSWORD_RESET',
      code: crypto.createHash('sha256').update(otpPlain).digest('hex'),
      expiresAt: new Date(Date.now() + 300000),
      usedAt: null,
      createdAt: new Date(),
    });

    const resetRes = await request(app.getHttpServer())
      .post('/auth/reset-password')
      .send({
        identifier: 'citizen@example.test',
        code: otpPlain,
        newPassword: 'ResetPass#2026!',
      })
      .expect(200);
    expect(resetRes.body.data.reset).toBe(true);
    // MFA remains enforced on subsequent login (password reset cannot bypass MFA)
    expect(users[0].mfaEnabled).toBe(true);
    expect(users[0].mfaSecret).toMatch(/^enc:v1:/);

    const postResetLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ identifier: 'citizen@example.test', password: 'ResetPass#2026!' })
      .expect(200);
    expect(postResetLogin.body.data.mfaRequired).toBe(true);
    expect(postResetLogin.body.data.accessToken).toBeUndefined();

    // Logout clears cookie transport auth & CSRF cookies
    const logoutRes = await request(app.getHttpServer())
      .post('/auth/logout')
      .set('x-test-user', JSON.stringify({ id: 'u-1', roles: ['citizen'], sid: 'rt-active-1' }))
      .send({})
      .expect(200);
    const setCookies = (logoutRes.headers['set-cookie'] as unknown as string[]) || [];
    expect(setCookies.some((c) => c.startsWith('mesob_access_token=;') || c.includes('mesob_access_token=;'))).toBe(true);
    expect(setCookies.some((c) => c.includes('mesob_refresh_token=;'))).toBe(true);
    expect(setCookies.some((c) => c.includes('mesob_csrf_token=;'))).toBe(true);
  });

  it('updates demographic profile cleanly without leaking sensitive fields', async () => {
    const userHeader = JSON.stringify({ id: 'u-1', roles: ['citizen'] });

    const res = await request(app.getHttpServer())
      .put('/auth/profile')
      .set('x-test-user', userHeader)
      .send({ firstName: 'Hanna', city: 'Wolkite', kebele: '03' })
      .expect(200);

    expect(res.body.data.user.citizenProfile.city).toBe('Wolkite');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.user.mfaSecret).toBeUndefined();
  });

  it('verifies every @@map table in prisma/schema.prisma has ENABLE ROW LEVEL SECURITY in SQL migrations', () => {
    const rootDir = path.resolve(__dirname, '../../..');
    const schema = fs.readFileSync(path.join(rootDir, 'prisma/schema.prisma'), 'utf8');
    const mappedTables = [...schema.matchAll(/@@map\("([^"]+)"\)/g)].map((m) => m[1]);

    const migrationsRoot = path.join(rootDir, 'prisma/migrations');
    const sqlFiles = fs
      .readdirSync(migrationsRoot, { recursive: true })
      .map((f) => String(f))
      .filter((f) => f.endsWith('.sql'));
    const allMigrationSql = sqlFiles
      .map((f) => fs.readFileSync(path.join(migrationsRoot, f), 'utf8'))
      .join('\n');

    const missingRls = mappedTables.filter((tableName) => {
      const escaped = tableName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return !new RegExp(
        `ALTER\\s+TABLE\\s+(public\\.)?"?${escaped}"?\\s+ENABLE\\s+ROW\\s+LEVEL\\s+SECURITY`,
        'i',
      ).test(allMigrationSql);
    });

    expect(mappedTables.length).toBeGreaterThanOrEqual(47);
    expect(missingRls).toEqual([]);
  });

  it('clears auth/CSRF cookies on logout and rejects unrecognized forgot-password DTO properties', async () => {
    const userHeader = JSON.stringify({ id: 'u-1', roles: ['citizen'] });

    const logoutRes = await request(app.getHttpServer())
      .post('/auth/logout')
      .set('x-test-user', userHeader)
      .send({})
      .expect(200);

    const rawSetCookies = logoutRes.headers['set-cookie'];
    const setCookies: string[] = Array.isArray(rawSetCookies)
      ? rawSetCookies
      : rawSetCookies
        ? [rawSetCookies]
        : [];
    expect(setCookies.some((c) => c.startsWith('mesob_access_token=;') && /Expires=Thu, 01 Jan 1970/i.test(c))).toBe(true);
    expect(setCookies.some((c) => c.startsWith('mesob_refresh_token=;') && /Expires=Thu, 01 Jan 1970/i.test(c))).toBe(true);
    expect(setCookies.some((c) => c.startsWith('mesob_csrf_token=;') && /Expires=Thu, 01 Jan 1970/i.test(c))).toBe(true);

    // Unexpected `email` property rejected (400); `{ identifier }` fails closed (503) without SMS gateway
    await request(app.getHttpServer())
      .post('/auth/forgot-password')
      .send({ email: 'citizen@example.test' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/auth/forgot-password')
      .send({ identifier: 'citizen@example.test' })
      .expect(503);
  });

  it('bootstraps host-only CSRF cookie and enforces CORS origin allowlist', async () => {
    const csrfRes = await request(app.getHttpServer())
      .get('/auth/csrf')
      .expect(200);

    const token = csrfRes.body?.csrfToken ?? csrfRes.body?.data?.csrfToken;
    expect(typeof token).toBe('string');
    expect(token.length).toBeGreaterThanOrEqual(32);
    expect(csrfRes.headers['x-csrf-token']).toBe(token);

    const rawSetCookies = csrfRes.headers['set-cookie'];
    const setCookies: string[] = Array.isArray(rawSetCookies)
      ? rawSetCookies
      : rawSetCookies
        ? [rawSetCookies]
        : [];
    const csrfCookie = setCookies.find((c) => c.startsWith('mesob_csrf_token='));
    expect(csrfCookie).toBeDefined();
    expect(csrfCookie).not.toMatch(/Domain=/i);
    expect(csrfCookie).toMatch(/SameSite=Lax/i);

    const { createCorsOriginChecker } = await import('../src/config/env.validation');
    const checker = createCorsOriginChecker(['https://wolkitemesob.et']);
    await new Promise<void>((resolve, reject) => {
      checker('https://wolkitemesob.et', (err, allowed) => {
        if (err || !allowed) return reject(err ?? new Error('Expected origin to be allowed'));
        resolve();
      });
    });
    await new Promise<void>((resolve, reject) => {
      checker('https://wolkitemesob.et.evil.com', (err, allowed) => {
        if (!allowed) return resolve();
        reject(new Error(`Expected unapproved origin to be rejected (err=${String(err)})`));
      });
    });
  });
});
