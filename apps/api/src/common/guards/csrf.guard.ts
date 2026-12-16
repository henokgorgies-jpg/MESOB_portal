import * as crypto from 'node:crypto';
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { SKIP_CSRF_KEY } from '../decorators/auth.decorator';

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const EXEMPT_POST_PATHS = new Set(['/auth/login', '/auth/register', '/complaints']);

function normalizeRoutePath(req: Request): string {
  const rawPath = (req.path || req.url || '').split('?')[0];
  const stripped = rawPath.replace(/^\/api\/v\d+(?=\/|$)/i, '');
  const withLeadingSlash = stripped.startsWith('/') ? stripped : `/${stripped}`;
  return withLeadingSlash.length > 1 ? withLeadingSlash.replace(/\/+$/, '') : withLeadingSlash;
}

@Injectable()
export class CsrfGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    if (!req) {
      return true;
    }

    const method = (req.method || 'GET').toUpperCase();
    if (!STATE_CHANGING_METHODS.has(method)) {
      return true;
    }

    const skipCsrf = this.reflector.getAllAndOverride<boolean>(SKIP_CSRF_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (skipCsrf) {
      return true;
    }

    if (method === 'POST' && EXEMPT_POST_PATHS.has(normalizeRoutePath(req))) {
      return true;
    }

    const authHeader = req.headers['authorization'];
    if (typeof authHeader === 'string' && /^Bearer\s+\S+/i.test(authHeader.trim())) {
      return true;
    }

    const cookies = (req.cookies ?? {}) as Record<string, unknown>;
    const hasAuthCookie =
      typeof cookies['mesob_access_token'] === 'string' ||
      typeof cookies['mesob_refresh_token'] === 'string';

    if (!hasAuthCookie) {
      return true;
    }

    const rawHeaderToken = req.headers['x-csrf-token'];
    const headerToken = Array.isArray(rawHeaderToken) ? rawHeaderToken[0] : rawHeaderToken;
    const cookieToken = cookies['mesob_csrf_token'];

    if (
      typeof headerToken !== 'string' ||
      typeof cookieToken !== 'string' ||
      !headerToken ||
      !cookieToken
    ) {
      throw new ForbiddenException('Invalid or missing CSRF token');
    }

    const headerBuf = Buffer.from(headerToken, 'utf8');
    const cookieBuf = Buffer.from(cookieToken, 'utf8');
    if (headerBuf.length !== cookieBuf.length || !crypto.timingSafeEqual(headerBuf, cookieBuf)) {
      throw new ForbiddenException('Invalid or missing CSRF token');
    }

    return true;
  }
}
