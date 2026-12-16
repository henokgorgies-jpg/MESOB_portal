import * as crypto from 'node:crypto';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Put,
  Req,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { Public, SkipCsrf } from '../../common/decorators/auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthService } from './auth.service';
import {
  ChangePasswordDto,
  DisableMfaDto,
  ForgotPasswordDto,
  LoginDto,
  LogoutDto,
  MfaCodeDto,
  MfaVerifyLoginDto,
  RefreshDto,
  RegisterDto,
  ResetPasswordDto,
  UpdateProfileDto,
} from './dto/auth.dto';

const ACCESS_COOKIE_NAME = 'mesob_access_token';
const REFRESH_COOKIE_NAME = 'mesob_refresh_token';
const CSRF_COOKIE_NAME = 'mesob_csrf_token';
const ACCESS_MAX_AGE_MS = 15 * 60 * 1000;
const REFRESH_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly config: ConfigService,
  ) {}

  private isHttpsOrForced(req: Request): boolean {
    if (process.env.COOKIE_SECURE === 'true') {
      return true;
    }
    if (req.secure) {
      return true;
    }
    const forwardedProto = req.headers['x-forwarded-proto'];
    if (typeof forwardedProto === 'string') {
      return forwardedProto.split(',')[0].trim().toLowerCase() === 'https';
    }
    return false;
  }

  private getRefreshCookiePath(): string {
    const prefix = (this.config.get<string>('API_PREFIX') || 'api/v1').replace(/^\/+|\/+$/g, '');
    return `/${prefix}/auth`;
  }

  private setAuthCookies(
    req: Request,
    res: Response,
    accessToken: string,
    refreshToken: string,
  ): void {
    const secure = this.isHttpsOrForced(req);
    const csrfToken = crypto.randomBytes(32).toString('hex');

    res.cookie(ACCESS_COOKIE_NAME, accessToken, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: ACCESS_MAX_AGE_MS,
      secure,
    });

    res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      path: this.getRefreshCookiePath(),
      maxAge: REFRESH_MAX_AGE_MS,
      secure,
    });

    res.cookie(CSRF_COOKIE_NAME, csrfToken, {
      httpOnly: false,
      sameSite: 'lax',
      path: '/',
      maxAge: REFRESH_MAX_AGE_MS,
      secure,
    });
    res.setHeader('X-CSRF-Token', csrfToken);
  }

  private clearAuthCookies(req: Request, res: Response): void {
    const secure = this.isHttpsOrForced(req);

    res.clearCookie(ACCESS_COOKIE_NAME, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure,
    });

    res.clearCookie(REFRESH_COOKIE_NAME, {
      httpOnly: true,
      sameSite: 'lax',
      path: this.getRefreshCookiePath(),
      secure,
    });

    res.clearCookie(CSRF_COOKIE_NAME, {
      httpOnly: false,
      sameSite: 'lax',
      path: '/',
      secure,
    });
  }

  @Public()
  @Get('csrf')
  @ApiOperation({ summary: 'Bootstrap host-only CSRF double-submit token' })
  getCsrfToken(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const existing = req.cookies?.[CSRF_COOKIE_NAME];
    const csrfToken =
      typeof existing === 'string' && existing.length >= 32
        ? existing
        : crypto.randomBytes(32).toString('hex');

    res.cookie(CSRF_COOKIE_NAME, csrfToken, {
      httpOnly: false,
      sameSite: 'lax',
      path: '/',
      maxAge: REFRESH_MAX_AGE_MS,
      secure: this.isHttpsOrForced(req),
    });
    res.setHeader('X-CSRF-Token', csrfToken);

    return { csrfToken };
  }

  private getAuditMeta(req: Request) {
    return {
      ipAddress: req.ip || null,
      userAgent: typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : null,
    };
  }

  private isCookieTransport(req: Request): boolean {
    const header = req.headers['x-auth-transport'];
    return typeof header === 'string' && header.trim().toLowerCase() === 'cookie';
  }

  @Public()
  @SkipCsrf()
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @Post('register')
  @ApiOperation({ summary: 'Register a new citizen account' })
  async register(
    @Body() dto: RegisterDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.register(dto, this.getAuditMeta(req));
    this.setAuthCookies(req, res, result.accessToken, result.refreshToken);

    if (this.isCookieTransport(req)) {
      return { user: result.user };
    }
    return result;
  }

  @Public()
  @SkipCsrf()
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login with phone/email and password' })
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(dto, this.getAuditMeta(req));
    if (result.mfaRequired || !('accessToken' in result)) {
      return {
        mfaRequired: true,
        mfaChallengeToken: result.mfaChallengeToken,
        user: result.user,
      };
    }

    this.setAuthCookies(req, res, result.accessToken, result.refreshToken);

    if (this.isCookieTransport(req)) {
      return { user: result.user };
    }
    return result;
  }

  @Public()
  @SkipCsrf()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('mfa/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Complete login with TOTP MFA verification code' })
  async verifyMfaLogin(
    @Body() dto: MfaVerifyLoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.verifyMfaLogin(dto, this.getAuditMeta(req));
    this.setAuthCookies(req, res, result.accessToken, result.refreshToken);

    if (this.isCookieTransport(req)) {
      return { user: result.user };
    }
    return result;
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token' })
  async refresh(
    @Body() dto: RefreshDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const cookieToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    const rawToken = dto.refreshToken || cookieToken;
    const result = await this.authService.refreshToken(rawToken, this.getAuditMeta(req));
    this.setAuthCookies(req, res, result.accessToken, result.refreshToken);

    if (this.isCookieTransport(req)) {
      return { authenticated: true };
    }
    return result;
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Logout and revoke refresh token' })
  async logout(
    @Body() dto: LogoutDto,
    @CurrentUser() user: { id: string; sid?: string },
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const cookieToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    const rawToken = dto.refreshToken || cookieToken;
    const result = await this.authService.logout(
      user.id,
      rawToken,
      user.sid,
      this.getAuditMeta(req),
    );
    this.clearAuthCookies(req, res);
    return result;
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get authenticated user profile' })
  me(@CurrentUser() user: Record<string, unknown>) {
    const {
      id,
      email,
      phone,
      firstName,
      lastName,
      roles,
      institutionIds,
      emailVerified,
      phoneVerified,
      mfaEnabled,
    } = user;
    return {
      user: {
        id,
        email,
        phone,
        firstName,
        lastName,
        roles,
        institutionIds,
        emailVerified,
        phoneVerified,
        mfaEnabled: Boolean(mfaEnabled),
      },
    };
  }

  @Get('profile')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get full profile and citizen demographic record' })
  profile(@CurrentUser('id') userId: string) {
    return this.authService.getProfile(userId);
  }

  @Put('profile')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update profile and citizen address details' })
  updateProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateProfileDto,
    @Req() req: Request,
  ) {
    return this.authService.updateProfile(userId, dto, this.getAuditMeta(req));
  }

  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Change password and revoke active refresh sessions' })
  async changePassword(
    @CurrentUser('id') userId: string,
    @Body() dto: ChangePasswordDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.changePassword(userId, dto, this.getAuditMeta(req));
    this.clearAuthCookies(req, res);
    return result;
  }

  @Post('mfa/setup')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Generate encrypted TOTP secret and authenticator QR code' })
  setupMfa(@CurrentUser('id') userId: string, @Req() req: Request) {
    return this.authService.setupMfa(userId, this.getAuditMeta(req));
  }

  @Post('mfa/enable')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verify TOTP code and enable MFA' })
  enableMfa(
    @CurrentUser('id') userId: string,
    @Body() dto: MfaCodeDto,
    @Req() req: Request,
  ) {
    return this.authService.enableMfa(userId, dto.code, this.getAuditMeta(req));
  }

  @Post('mfa/disable')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verify password and TOTP code before disabling MFA' })
  disableMfa(
    @CurrentUser('id') userId: string,
    @Body() dto: DisableMfaDto,
    @Req() req: Request,
  ) {
    return this.authService.disableMfa(userId, dto.password, dto.code, this.getAuditMeta(req));
  }

  @Public()
  @SkipCsrf()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request password reset code (fail-closed when delivery gateway unconfigured)' })
  forgotPassword(@Body() dto: ForgotPasswordDto, @Req() req: Request) {
    return this.authService.forgotPassword(dto, this.getAuditMeta(req));
  }

  @Public()
  @SkipCsrf()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Complete password reset using time-bound OTP and revoke sessions' })
  resetPassword(@Body() dto: ResetPasswordDto, @Req() req: Request) {
    return this.authService.resetPassword(dto, this.getAuditMeta(req));
  }
}
