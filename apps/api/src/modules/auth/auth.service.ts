import * as crypto from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import * as QRCode from 'qrcode';
import * as speakeasy from 'speakeasy';
import { v4 as uuidv4 } from 'uuid';
import { AuditService } from '../../common/services/audit.service';
import { PrismaService } from '../../prisma/prisma.service';
import { IntegrationsService } from '../integrations/integrations.service';
import {
  ChangePasswordDto,
  ForgotPasswordDto,
  LoginDto,
  MfaVerifyLoginDto,
  RegisterDto,
  ResetPasswordDto,
  UpdateProfileDto,
} from './dto/auth.dto';

export interface AuthAuditMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const PASSWORD_RESET_TTL_MS = 15 * 60 * 1000;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly auditService: AuditService,
    @Optional() private readonly integrations?: IntegrationsService,
  ) {}

  private hashToken(rawToken: string): string {
    return crypto.createHash('sha256').update(rawToken).digest('hex');
  }

  async register(dto: RegisterDto, meta?: AuthAuditMeta) {
    if (!dto.phone && !dto.email) {
      throw new BadRequestException('Phone or email is required');
    }

    if (dto.phone) {
      const existingPhone = await this.prisma.user.findUnique({ where: { phone: dto.phone } });
      if (existingPhone) {
        throw new BadRequestException('Unable to complete registration with provided details');
      }
    }
    if (dto.email) {
      const existingEmail = await this.prisma.user.findUnique({ where: { email: dto.email } });
      if (existingEmail) {
        throw new BadRequestException('Unable to complete registration with provided details');
      }
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const citizenRole = await this.prisma.role.findUnique({ where: { name: 'citizen' } });
    const roles = [citizenRole?.name || 'citizen'];

    const user = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          phone: dto.phone,
          email: dto.email,
          passwordHash,
          firstName: dto.firstName,
          lastName: dto.lastName,
          middleName: dto.middleName,
          gender: dto.gender,
          status: 'ACTIVE',
          userRoles: citizenRole ? { create: { roleId: citizenRole.id } } : undefined,
        },
      });
      await tx.citizenProfile.create({ data: { userId: created.id } });
      return created;
    });

    const tokens = await this.generateTokens(this.prisma, user.id, roles);

    await this.auditService.log({
      userId: user.id,
      action: 'REGISTER',
      resource: 'auth',
      resourceId: user.id,
      newValues: { roles },
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return {
      user: this.sanitizeUser(user, roles, []),
      ...tokens,
    };
  }

  async login(dto: LoginDto, meta?: AuthAuditMeta) {
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: dto.identifier }, { phone: dto.identifier }],
        deletedAt: null,
      },
      include: {
        userRoles: { include: { role: true } },
        institutionUsers: true,
      },
    });

    if (!user) {
      await this.auditService.log({
        userId: null,
        action: 'LOGIN_FAILED',
        resource: 'auth',
        newValues: { reason: 'invalid_credentials' },
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      await this.auditService.log({
        userId: user.id,
        action: 'LOGIN_LOCKED',
        resource: 'auth',
        resourceId: user.id,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      const attempts = user.loginAttempts + 1;
      const lockUntil = attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;
      await this.prisma.user.update({
        where: { id: user.id },
        data: { loginAttempts: attempts, lockedUntil: lockUntil },
      });
      await this.auditService.log({
        userId: user.id,
        action: 'LOGIN_FAILED',
        resource: 'auth',
        resourceId: user.id,
        newValues: { attempts, locked: Boolean(lockUntil) },
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.status !== 'ACTIVE') {
      await this.auditService.log({
        userId: user.id,
        action: 'LOGIN_FAILED',
        resource: 'auth',
        resourceId: user.id,
        newValues: { reason: 'inactive_account' },
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { loginAttempts: 0, lockedUntil: null, lastLoginAt: new Date() },
    });

    const roles = user.userRoles.map((ur) => ur.role.name);
    const institutionIds = user.institutionUsers.map((iu) => iu.institutionId);

    if (user.mfaEnabled && user.mfaSecret) {
      const mfaChallengeToken = this.jwtService.sign(
        { sub: user.id, purpose: 'mfa_login' },
        {
          secret: this.config.getOrThrow<string>('JWT_SECRET'),
          algorithm: 'HS256',
          expiresIn: '5m',
        },
      );
      await this.auditService.log({
        userId: user.id,
        action: 'MFA_CHALLENGE_ISSUED',
        resource: 'auth',
        resourceId: user.id,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });
      return {
        mfaRequired: true as const,
        mfaChallengeToken,
        user: this.sanitizeUser(user, roles, institutionIds),
      };
    }

    const tokens = await this.generateTokens(this.prisma, user.id, roles);

    await this.auditService.log({
      userId: user.id,
      action: 'LOGIN_SUCCESS',
      resource: 'auth',
      resourceId: user.id,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return {
      mfaRequired: false as const,
      user: this.sanitizeUser(user, roles, institutionIds),
      ...tokens,
    };
  }

  async verifyMfaLogin(dto: MfaVerifyLoginDto, meta?: AuthAuditMeta) {
    let payload: { sub: string; purpose?: string };
    try {
      payload = this.jwtService.verify<{ sub: string; purpose?: string }>(dto.challengeToken, {
        secret: this.config.getOrThrow<string>('JWT_SECRET'),
        algorithms: ['HS256'],
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired MFA challenge');
    }

    if (payload.purpose !== 'mfa_login' || !payload.sub) {
      throw new UnauthorizedException('Invalid MFA challenge token');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        userRoles: { include: { role: true } },
        institutionUsers: true,
      },
    });

    if (!user || user.status !== 'ACTIVE' || user.deletedAt !== null || !user.mfaEnabled || !user.mfaSecret) {
      throw new UnauthorizedException('MFA verification unavailable for this account');
    }

    const secret = this.decryptMfaSecret(user.mfaSecret);
    const verified = speakeasy.totp.verify({
      secret,
      encoding: 'base32',
      token: dto.code,
      window: 1,
    });

    if (!verified) {
      await this.auditService.log({
        userId: user.id,
        action: 'MFA_LOGIN_FAILED',
        resource: 'auth',
        resourceId: user.id,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });
      throw new UnauthorizedException('Invalid MFA verification code');
    }

    const roles = user.userRoles.map((ur) => ur.role.name);
    const institutionIds = user.institutionUsers.map((iu) => iu.institutionId);
    const tokens = await this.generateTokens(this.prisma, user.id, roles);

    await this.auditService.log({
      userId: user.id,
      action: 'MFA_LOGIN_SUCCESS',
      resource: 'auth',
      resourceId: user.id,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return {
      user: this.sanitizeUser(user, roles, institutionIds),
      ...tokens,
    };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        userRoles: { include: { role: true } },
        institutionUsers: true,
        citizenProfile: true,
      },
    });

    if (!user || user.deletedAt !== null) {
      throw new NotFoundException('User profile not found');
    }

    const roles = user.userRoles.map((ur) => ur.role.name);
    const institutionIds = user.institutionUsers.map((iu) => iu.institutionId);
    return {
      user: {
        ...this.sanitizeUser(user, roles, institutionIds),
        citizenProfile: user.citizenProfile || null,
      },
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto, meta?: AuthAuditMeta) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        userRoles: { include: { role: true } },
        institutionUsers: true,
        citizenProfile: true,
      },
    });

    if (!user || user.deletedAt !== null) {
      throw new NotFoundException('User not found');
    }

    const hasProfileFields = [
      dto.address,
      dto.city,
      dto.kebele,
      dto.zone,
      dto.region,
      dto.occupation,
      dto.nationalIdNo,
    ].some((value) => value !== undefined);

    const updated = await this.prisma.$transaction(async (tx) => {
      const savedUser = await tx.user.update({
        where: { id: userId },
        data: {
          firstName: dto.firstName ?? undefined,
          lastName: dto.lastName ?? undefined,
          middleName: dto.middleName ?? undefined,
          gender: dto.gender ?? undefined,
          preferredLanguage: dto.preferredLanguage ?? undefined,
        },
        include: {
          userRoles: { include: { role: true } },
          institutionUsers: true,
          citizenProfile: true,
        },
      });

      let citizenProfile = savedUser.citizenProfile;
      if (hasProfileFields) {
        citizenProfile = await tx.citizenProfile.upsert({
          where: { userId },
          create: {
            userId,
            address: dto.address,
            city: dto.city,
            kebele: dto.kebele,
            zone: dto.zone,
            region: dto.region,
            occupation: dto.occupation,
            nationalIdNo: dto.nationalIdNo,
          },
          update: {
            address: dto.address ?? undefined,
            city: dto.city ?? undefined,
            kebele: dto.kebele ?? undefined,
            zone: dto.zone ?? undefined,
            region: dto.region ?? undefined,
            occupation: dto.occupation ?? undefined,
            nationalIdNo: dto.nationalIdNo ?? undefined,
          },
        });
      }

      return { savedUser, citizenProfile };
    });

    await this.auditService.log({
      userId,
      action: 'PROFILE_UPDATED',
      resource: 'User',
      resourceId: userId,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    const roles = updated.savedUser.userRoles.map((ur) => ur.role.name);
    const institutionIds = updated.savedUser.institutionUsers.map((iu) => iu.institutionId);
    return {
      user: {
        ...this.sanitizeUser(updated.savedUser, roles, institutionIds),
        citizenProfile: updated.citizenProfile || null,
      },
    };
  }

  async changePassword(userId: string, dto: ChangePasswordDto, meta?: AuthAuditMeta) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.deletedAt !== null) {
      throw new NotFoundException('User not found');
    }

    const currentValid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!currentValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException('New password must differ from current password');
    }

    const newHash = await bcrypt.hash(dto.newPassword, 12);
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { passwordHash: newHash },
      });
      await tx.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    });

    await this.auditService.log({
      userId,
      action: 'PASSWORD_CHANGED',
      resource: 'auth',
      resourceId: userId,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return {
      changed: true,
      reauthRequired: true,
      message: 'Password updated and all active sessions revoked',
    };
  }

  async setupMfa(userId: string, meta?: AuthAuditMeta) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.deletedAt !== null) {
      throw new NotFoundException('User not found');
    }

    const label = user.email || user.phone || user.id;
    const secret = speakeasy.generateSecret({
      name: `Wolkite MESOB (${label})`,
      issuer: 'Wolkite MESOB',
      length: 20,
    });

    const encrypted = this.encryptMfaSecret(secret.base32);
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        mfaSecret: encrypted,
        mfaEnabled: false,
      },
    });

    const otpauthUrl =
      secret.otpauth_url ||
      speakeasy.otpauthURL({
        secret: secret.base32,
        label,
        issuer: 'Wolkite MESOB',
        encoding: 'base32',
      });

    const qrCodeDataUrl = await QRCode.toDataURL(otpauthUrl);

    await this.auditService.log({
      userId,
      action: 'MFA_SETUP_INITIATED',
      resource: 'auth',
      resourceId: userId,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return {
      qrCodeDataUrl,
      manualEntryKey: secret.base32,
      mfaEnabled: false,
    };
  }

  async enableMfa(userId: string, code: string, meta?: AuthAuditMeta) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.deletedAt !== null) {
      throw new NotFoundException('User not found');
    }
    if (!user.mfaSecret) {
      throw new BadRequestException('Initiate MFA setup before enabling MFA');
    }

    const secret = this.decryptMfaSecret(user.mfaSecret);
    const verified = speakeasy.totp.verify({
      secret,
      encoding: 'base32',
      token: code,
      window: 1,
    });

    if (!verified) {
      throw new BadRequestException('Invalid verification code for MFA setup');
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { mfaEnabled: true },
    });

    await this.auditService.log({
      userId,
      action: 'MFA_ENABLED',
      resource: 'auth',
      resourceId: userId,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return { mfaEnabled: true };
  }

  async disableMfa(userId: string, password: string, code: string, meta?: AuthAuditMeta) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.deletedAt !== null) {
      throw new NotFoundException('User not found');
    }

    const passwordValid = await bcrypt.compare(password, user.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    if (!user.mfaEnabled || !user.mfaSecret) {
      throw new BadRequestException('MFA is not currently enabled on this account');
    }

    const secret = this.decryptMfaSecret(user.mfaSecret);
    const verified = speakeasy.totp.verify({
      secret,
      encoding: 'base32',
      token: code,
      window: 1,
    });

    if (!verified) {
      throw new UnauthorizedException('Invalid MFA verification code');
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { mfaEnabled: false, mfaSecret: null },
    });

    await this.auditService.log({
      userId,
      action: 'MFA_DISABLED',
      resource: 'auth',
      resourceId: userId,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return { mfaEnabled: false };
  }

  async forgotPassword(dto: ForgotPasswordDto, meta?: AuthAuditMeta) {
    const smsConfigured = Boolean(
      this.config.get<string>('SMS_PROVIDER')?.trim() &&
        this.config.get<string>('SMS_API_KEY')?.trim() &&
        this.config.get<string>('SMS_GATEWAY_URL')?.trim(),
    );
    const simAllowed =
      this.config.get<string>('NODE_ENV') !== 'production' &&
      this.config.get<string>('ALLOW_INTEGRATION_SIMULATION') === 'true';

    if (!smsConfigured && !simAllowed) {
      throw new ServiceUnavailableException(
        'Password reset delivery is disabled until an SMS or email delivery gateway is configured',
      );
    }

    const identifier = dto.identifier.trim();
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: identifier }, { phone: identifier }],
        deletedAt: null,
        status: 'ACTIVE',
      },
    });

    if (user && user.phone && user.phoneVerified) {
      const code = String(crypto.randomInt(100000, 1000000));
      await this.prisma.$transaction(async (tx) => {
        await tx.otpCode.updateMany({
          where: { userId: user.id, type: 'PASSWORD_RESET', usedAt: null },
          data: { usedAt: new Date() },
        });
        await tx.otpCode.create({
          data: {
            userId: user.id,
            code: this.hashToken(code),
            type: 'PASSWORD_RESET',
            expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
          },
        });
      });

      if (this.integrations) {
        await this.integrations.sendSms(
          user.phone,
          `Your Wolkite MESOB password reset code is ${code}. Valid for 15 minutes.`,
        );
      }

      await this.auditService.log({
        userId: user.id,
        action: 'PASSWORD_RESET_REQUESTED',
        resource: 'auth',
        resourceId: user.id,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });
    }

    return {
      accepted: true,
      message: 'If the account exists and has a verified delivery channel, a reset code has been dispatched.',
    };
  }

  async resetPassword(dto: ResetPasswordDto, meta?: AuthAuditMeta) {
    const identifier = dto.identifier.trim();
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: identifier }, { phone: identifier }],
        deletedAt: null,
        status: 'ACTIVE',
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid reset credentials or expired code');
    }

    const otp = await this.prisma.otpCode.findFirst({
      where: {
        userId: user.id,
        type: 'PASSWORD_RESET',
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!otp) {
      throw new UnauthorizedException('Invalid reset credentials or expired code');
    }

    const expectedHash = Buffer.from(otp.code, 'hex');
    const providedHash = Buffer.from(this.hashToken(dto.code), 'hex');
    if (expectedHash.length !== providedHash.length || !crypto.timingSafeEqual(expectedHash, providedHash)) {
      throw new UnauthorizedException('Invalid reset credentials or expired code');
    }

    const newHash = await bcrypt.hash(dto.newPassword, 12);
    await this.prisma.$transaction(async (tx) => {
      await tx.otpCode.update({
        where: { id: otp.id },
        data: { usedAt: new Date() },
      });
      await tx.user.update({
        where: { id: user.id },
        data: { passwordHash: newHash, loginAttempts: 0, lockedUntil: null },
      });
      await tx.refreshToken.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    });

    await this.auditService.log({
      userId: user.id,
      action: 'PASSWORD_RESET_COMPLETED',
      resource: 'auth',
      resourceId: user.id,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return {
      reset: true,
      message: 'Password has been reset successfully. Please sign in with your new password.',
    };
  }

  async refreshToken(rawToken?: string, meta?: AuthAuditMeta) {
    if (!rawToken || typeof rawToken !== 'string') {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const tokenHash = this.hashToken(rawToken);
    const stored = await this.prisma.refreshToken.findUnique({
      where: { token: tokenHash },
      include: {
        user: {
          include: {
            userRoles: { include: { role: true } },
            institutionUsers: true,
          },
        },
      },
    });

    if (!stored) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (stored.revokedAt !== null) {
      await this.prisma.refreshToken.updateMany({
        where: { userId: stored.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await this.auditService.log({
        userId: stored.userId,
        action: 'REFRESH_REPLAY_DETECTED',
        resource: 'auth',
        resourceId: stored.id,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (!stored.user || stored.user.status !== 'ACTIVE' || stored.user.deletedAt !== null) {
      await this.prisma.refreshToken.updateMany({
        where: { userId: stored.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (stored.expiresAt <= new Date()) {
      await this.prisma.refreshToken.updateMany({
        where: { id: stored.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    try {
      this.jwtService.verify(rawToken, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
        algorithms: ['HS256'],
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const roles = stored.user.userRoles.map((ur) => ur.role.name);

    const rotated = await this.prisma.$transaction(async (tx) => {
      const revoked = await tx.refreshToken.updateMany({
        where: { id: stored.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      if (revoked.count !== 1) {
        await tx.refreshToken.updateMany({
          where: { userId: stored.userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
        throw new UnauthorizedException('Invalid or expired refresh token');
      }
      return this.generateTokens(tx, stored.userId, roles);
    });

    await this.auditService.log({
      userId: stored.userId,
      action: 'REFRESH_SUCCESS',
      resource: 'auth',
      resourceId: stored.id,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return rotated;
  }

  async logout(
    userId: string,
    rawToken?: string,
    sid?: string,
    meta?: AuthAuditMeta,
  ) {
    if (rawToken) {
      const tokenHash = this.hashToken(rawToken);
      const stored = await this.prisma.refreshToken.findUnique({
        where: { token: tokenHash },
      });
      if (!stored) {
        throw new NotFoundException('Refresh session not found');
      }
      if (stored.userId !== userId) {
        throw new ForbiddenException('Cannot revoke another user session');
      }
      await this.prisma.refreshToken.updateMany({
        where: { id: stored.id, userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    } else if (sid) {
      await this.prisma.refreshToken.updateMany({
        where: { id: sid, userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    await this.auditService.log({
      userId,
      action: 'LOGOUT',
      resource: 'auth',
      resourceId: sid ?? null,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return { message: 'Logged out successfully' };
  }

  private async generateTokens(
    db: Prisma.TransactionClient | PrismaService,
    userId: string,
    roles: string[],
  ) {
    const refreshSecret = this.config.getOrThrow<string>('JWT_REFRESH_SECRET');
    const accessSecret = this.config.getOrThrow<string>('JWT_SECRET');

    const refreshToken = this.jwtService.sign(
      { sub: userId, jti: uuidv4(), type: 'refresh' },
      {
        secret: refreshSecret,
        algorithm: 'HS256',
        expiresIn: this.config.get<string>('JWT_REFRESH_EXPIRES_IN', '7d'),
      },
    );

    const refreshRow = await db.refreshToken.create({
      data: {
        userId,
        token: this.hashToken(refreshToken),
        expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
      },
    });

    const accessToken = this.jwtService.sign(
      { sub: userId, roles, sid: refreshRow.id },
      {
        secret: accessSecret,
        algorithm: 'HS256',
        expiresIn: this.config.get<string>('JWT_EXPIRES_IN', '15m'),
      },
    );

    return { accessToken, refreshToken };
  }

  private getMfaEncryptionKey(): Buffer {
    const secret = this.config.getOrThrow<string>('JWT_SECRET');
    return crypto.createHash('sha256').update(`mesob-mfa:${secret}`).digest();
  }

  private encryptMfaSecret(base32Secret: string): string {
    const key = this.getMfaEncryptionKey();
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    const encrypted = Buffer.concat([cipher.update(base32Secret, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `enc:v1:${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
  }

  private decryptMfaSecret(storedSecret: string): string {
    if (!storedSecret.startsWith('enc:v1:')) {
      return storedSecret;
    }
    const parts = storedSecret.split(':');
    if (parts.length !== 5) {
      throw new UnauthorizedException('Corrupted MFA secret state');
    }
    const [, , ivHex, tagHex, cipherHex] = parts;
    const key = this.getMfaEncryptionKey();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(cipherHex, 'hex')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  }

  private sanitizeUser(user: any, roles: string[], institutionIds: string[]) {
    const {
      passwordHash: _passwordHash,
      mfaSecret: _mfaSecret,
      userRoles: _userRoles,
      institutionUsers: _institutionUsers,
      citizenProfile: _citizenProfile,
      ...safe
    } = user;
    return {
      ...safe,
      roles,
      institutionIds,
    };
  }
}
