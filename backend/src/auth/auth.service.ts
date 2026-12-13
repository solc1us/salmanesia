import {
  BadRequestException,
  ConflictException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { Prisma } from '../generated/prisma/client.js';
import { Role } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';

const safeUserSelect = {
  id: true,
  name: true,
  username: true,
  email: true,
  role: true,
} as const;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async register({
    name,
    username,
    email,
    password,
  }: {
    name?: unknown;
    username?: unknown;
    email?: unknown;
    password?: unknown;
  }) {
    if (
      typeof name !== 'string' ||
      !name.trim() ||
      typeof username !== 'string' ||
      !username.trim() ||
      typeof email !== 'string' ||
      !email.trim() ||
      typeof password !== 'string' ||
      !password.trim()
    ) {
      throw new BadRequestException(
        'Name, username, email and password are required',
      );
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      throw new BadRequestException('Email is invalid');
    }
    if (Buffer.byteLength(password, 'utf8') > 72) {
      throw new BadRequestException('Password must be at most 72 UTF-8 bytes');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    try {
      return await this.prisma.user.create({
        data: {
          name: name.trim(),
          username: username.trim().toLowerCase(),
          email: normalizedEmail,
          passwordHash,
          role: Role.USER,
        },
        select: safeUserSelect,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Username or email is already in use');
      }
      throw error;
    }
  }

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

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: safeUserSelect,
    });
    if (!user) {
      throw new UnauthorizedException('Account is unavailable');
    }
    return user;
  }
}
