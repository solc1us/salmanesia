import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { Role } from '../generated/prisma/enums.js';

export type AuthenticatedRequest = Request & {
  user: { sub: string; role: Role };
};

@Injectable()
export class JwtGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = /^Bearer (\S+)$/i.exec(
      request.headers.authorization ?? '',
    )?.[1];
    if (!token) {
      throw new UnauthorizedException();
    }

    try {
      const claims = await this.jwt.verifyAsync<{
        sub?: unknown;
        role?: unknown;
        exp?: unknown;
      }>(token);
      if (
        typeof claims.sub !== 'string' ||
        !claims.sub.trim() ||
        (claims.role !== Role.USER && claims.role !== Role.ADMIN) ||
        typeof claims.exp !== 'number' ||
        !Number.isFinite(claims.exp)
      ) {
        throw new UnauthorizedException();
      }
      request.user = { sub: claims.sub, role: claims.role };
      return true;
    } catch {
      throw new UnauthorizedException();
    }
  }
}
