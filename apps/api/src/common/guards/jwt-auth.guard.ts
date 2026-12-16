import { Injectable, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { isObservable, lastValueFrom } from 'rxjs';
import { IS_PUBLIC_KEY } from '../decorators/auth.decorator';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      const request = context.switchToHttp().getRequest();
      try {
        const res = super.canActivate(context);
        const activated = isObservable(res) ? await lastValueFrom(res) : await res;
        return Boolean(activated);
      } catch {
        if (request) {
          request.user = undefined;
        }
        return true;
      }
    }

    const res = super.canActivate(context);
    const activated = isObservable(res) ? await lastValueFrom(res) : await res;
    return Boolean(activated);
  }
}
