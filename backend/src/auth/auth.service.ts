import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async login(username: unknown, password: unknown) {
    if (
      typeof username !== 'string' ||
      !username.trim() ||
      typeof password !== 'string' ||
      !password.trim() ||
      Buffer.byteLength(password, 'utf8') > 72
    ) {
      throw new BadRequestException(
        'A username and valid password are required',
      );
    }

    const account = await this.prisma.user
      .findUnique({
        where: { username: username.trim().toLowerCase() },
        select: {
          id: true,
          name: true,
          username: true,
          email: true,
          role: true,
          passwordHash: true,
        },
      })
      .catch(() => {
        throw new ServiceUnavailableException('Database unavailable');
      });

    if (!account || !(await bcrypt.compare(password, account.passwordHash))) {
      throw new UnauthorizedException('Invalid username or password');
    }

    const user = {
      id: account.id,
      name: account.name,
      username: account.username,
      email: account.email,
      role: account.role,
    };
    const accessToken = await this.jwt.signAsync({
      sub: user.id,
      role: user.role,
    });
    return { accessToken, user };
  }
}
