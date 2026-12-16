import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

const REDACTED_KEYS = new Set([
  'password',
  'passwordhash',
  'token',
  'accesstoken',
  'refreshtoken',
  'secret',
  'mfasecret',
  'nationalid',
  'phone',
  'phonenumber',
  'consenttoken',
  'otp',
  'code',
  'authorization',
  'cookie',
  'csrftoken',
]);

export interface AuditLogInput {
  userId?: string | null;
  action: string;
  resource: string;
  resourceId?: string | null;
  oldValues?: unknown;
  newValues?: unknown;
  ipAddress?: string | null;
  userAgent?: string | null;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  async log(entry: AuditLogInput): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          userId: entry.userId ?? null,
          action: entry.action,
          resource: entry.resource,
          resourceId: entry.resourceId ?? null,
          oldValues:
            entry.oldValues !== undefined
              ? (this.redactValue(entry.oldValues) as Prisma.InputJsonValue)
              : Prisma.JsonNull,
          newValues:
            entry.newValues !== undefined
              ? (this.redactValue(entry.newValues) as Prisma.InputJsonValue)
              : Prisma.JsonNull,
          ipAddress: entry.ipAddress ?? null,
          userAgent: entry.userAgent ?? null,
        },
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.warn(`Failed to persist audit log (${entry.action} ${entry.resource}): ${msg}`);
    }
  }

  private redactValue(value: unknown, depth = 0): unknown {
    if (value === null || value === undefined) {
      return null;
    }
    if (depth > 6) {
      return '[TRUNCATED]';
    }
    if (value instanceof Date) {
      return value.toISOString();
    }
    if (Array.isArray(value)) {
      return value.map((item) => this.redactValue(item, depth + 1));
    }
    if (typeof value === 'object') {
      const out: Record<string, unknown> = {};
      for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
        const normalizedKey = key.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (REDACTED_KEYS.has(normalizedKey)) {
          out[key] = '[REDACTED]';
        } else {
          out[key] = this.redactValue(val, depth + 1);
        }
      }
      return out;
    }
    if (typeof value === 'string' && value.length > 512) {
      return `${value.slice(0, 512)}...[TRUNCATED]`;
    }
    return value;
  }
}
