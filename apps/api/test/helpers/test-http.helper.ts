import {
  CanActivate,
  ExecutionContext,
  INestApplication,
  Injectable,
  UnauthorizedException,
  ValidationPipe,
} from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { IS_PUBLIC_KEY } from '../../src/common/decorators/auth.decorator';
import { GlobalExceptionFilter } from '../../src/common/filters/global-exception.filter';
import { RolesGuard } from '../../src/common/guards/roles.guard';
import { ResponseInterceptor } from '../../src/common/interceptors/response.interceptor';
import { AuditService } from '../../src/common/services/audit.service';

@Injectable()
export class HeaderAuthTestGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const req = context.switchToHttp().getRequest();
    const rawUser = req.headers['x-test-user'];
    if (typeof rawUser === 'string' && rawUser.trim()) {
      req.user = JSON.parse(rawUser);
      return true;
    }

    if (isPublic) {
      req.user = undefined;
      return true;
    }

    throw new UnauthorizedException('Authentication required');
  }
}

export async function createControllerTestApp(options: {
  controllers: any[];
  providers: any[];
}): Promise<INestApplication> {
  const auditMock = {
    log: jest.fn().mockResolvedValue(undefined),
  };

  const moduleRef = await Test.createTestingModule({
    controllers: options.controllers,
    providers: [
      ...options.providers,
      { provide: AuditService, useValue: auditMock },
      { provide: APP_GUARD, useClass: HeaderAuthTestGuard },
      { provide: APP_GUARD, useClass: RolesGuard },
      { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
      { provide: APP_FILTER, useClass: GlobalExceptionFilter },
    ],
  }).compile();

  const app = moduleRef.createNestApplication();
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  await app.init();
  return app;
}
