import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  ServiceUnavailableException,
  UnauthorizedException,
  ValidationPipe,
  type ExecutionContext,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { AdminGuard } from '../src/auth/admin.guard.js';
import { LoginDto, RegisterDto } from '../src/auth/auth.dto.js';
import { AuthService } from '../src/auth/auth.service.js';
import { JwtGuard } from '../src/auth/jwt.guard.js';
import { Prisma } from '../src/generated/prisma/client.js';
import { Role } from '../src/generated/prisma/enums.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';

function createContext(request: Record<string, unknown>) {
  return {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
}

const pipe = new ValidationPipe({
  transform: true,
  whitelist: true,
  forbidNonWhitelisted: true,
});

describe('Auth DTO', () => {
  const validateRegister = (body: unknown) =>
    pipe.transform(body, { type: 'body', metatype: RegisterDto });
  const validateLogin = (body: unknown) =>
    pipe.transform(body, { type: 'body', metatype: LoginDto });

  it('normalizes register identity fields and keeps password intact', async () => {
    const result = await validateRegister({
      name: '  Peserta Uji  ',
      username: '  Peserta01  ',
      email: '  Peserta@Example.COM  ',
      password: '  Secret123!  ',
    });
    expect(result).toEqual({
      name: 'Peserta Uji',
      username: 'peserta01',
      email: 'peserta@example.com',
      password: '  Secret123!  ',
    });
  });

  it.each([
    {},
    {
      name: '   ',
      username: 'peserta',
      email: 'peserta@example.com',
      password: 'Password123!',
    },
    {
      name: 'Peserta',
      username: '   ',
      email: 'peserta@example.com',
      password: 'Password123!',
    },
    {
      name: 'Peserta',
      username: 'peserta',
      email: 'bukan-email',
      password: 'Password123!',
    },
    {
      name: 'Peserta',
      username: 'peserta',
      email: 'peserta@example.com',
      password: '   ',
    },
    {
      name: 'Peserta',
      username: 'peserta',
      email: 'peserta@example.com',
      password: 'Password123!',
      role: 'ADMIN',
    },
  ])('rejects invalid register body %j', async (body) => {
    await expect(validateRegister(body)).rejects.toMatchObject({ status: 400 });
  });

  it('normalizes login username and keeps password intact', async () => {
    const result = await validateLogin({
      username: '  BuDi  ',
      password: '  Pass123!  ',
    });
    expect(result).toEqual({
      username: 'budi',
      password: '  Pass123!  ',
    });
  });

  it.each([
    {},
    { username: '   ', password: 'Password123!' },
    { username: 'budi', password: '   ' },
    { username: 'budi', password: 'Password123!', role: 'ADMIN' },
  ])('rejects invalid login body %j', async (body) => {
    await expect(validateLogin(body)).rejects.toMatchObject({ status: 400 });
  });
});

describe('AuthService', () => {
  const userRecord = {
    id: 'c366114c-aadb-4c98-a767-09c777abc109',
    name: 'Peserta Uji',
    username: 'peserta',
    email: 'peserta@example.com',
    role: Role.USER,
  };

  it('registers user as USER, hashes raw password, and omits passwordHash', async () => {
    const create = vi.fn().mockResolvedValue(userRecord);
    const prisma = { user: { create } };
    const jwt = { signAsync: vi.fn() };
    const service = new AuthService(
      prisma as unknown as PrismaService,
      jwt as unknown as JwtService,
    );

    const rawPassword = '  Password123!  ';
    const result = await service.register({
      name: '  Peserta Uji  ',
      username: '  Peserta  ',
      email: '  Peserta@Example.com  ',
      password: rawPassword,
    });

    expect(result).toEqual(userRecord);
    expect(result).not.toHaveProperty('passwordHash');

    const callArg = create.mock.calls[0][0] as {
      data: {
        name: string;
        username: string;
        email: string;
        passwordHash: string;
        role: Role;
      };
      select: Record<string, boolean>;
    };
    expect(callArg.data.name).toBe('Peserta Uji');
    expect(callArg.data.username).toBe('peserta');
    expect(callArg.data.email).toBe('peserta@example.com');
    expect(callArg.data.role).toBe(Role.USER);
    expect(callArg.select.passwordHash).toBeUndefined();
    await expect(
      bcrypt.compare(rawPassword, callArg.data.passwordHash),
    ).resolves.toBe(true);
    await expect(
      bcrypt.compare(rawPassword.trim(), callArg.data.passwordHash),
    ).resolves.toBe(false);
  });

  it('throws ConflictException on duplicate username or email', async () => {
    const duplicateError = new Prisma.PrismaClientKnownRequestError(
      'Unique constraint failed',
      { code: 'P2002', clientVersion: '7.0.0' },
    );
    const prisma = { user: { create: vi.fn().mockRejectedValue(duplicateError) } };
    const service = new AuthService(
      prisma as unknown as PrismaService,
      {} as JwtService,
    );

    await expect(
      service.register({
        name: 'Peserta Uji',
        username: 'peserta',
        email: 'peserta@example.com',
        password: 'Password123!',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('rejects passwords longer than 72 UTF-8 bytes on register', async () => {
    const service = new AuthService(
      { user: { create: vi.fn() } } as unknown as PrismaService,
      {} as JwtService,
    );

    await expect(
      service.register({
        name: 'Peserta Uji',
        username: 'peserta',
        email: 'peserta@example.com',
        password: 'a'.repeat(73),
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.register({
        name: 'Peserta Uji',
        username: 'peserta',
        email: 'peserta@example.com',
        password: '😀'.repeat(19),
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('logs in with valid credentials and omits passwordHash', async () => {
    const rawPassword = '  Password123!  ';
    const passwordHash = await bcrypt.hash(rawPassword, 4);
    const findUnique = vi
      .fn()
      .mockResolvedValue({ ...userRecord, passwordHash });
    const signAsync = vi.fn().mockResolvedValue('signed-jwt-token');
    const service = new AuthService(
      { user: { findUnique } } as unknown as PrismaService,
      { signAsync } as unknown as JwtService,
    );

    const result = await service.login('  PESERTA  ', rawPassword);

    expect(findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { username: 'peserta' } }),
    );
    expect(signAsync).toHaveBeenCalledWith({
      sub: userRecord.id,
      role: Role.USER,
    });
    expect(result).toEqual({
      accessToken: 'signed-jwt-token',
      user: userRecord,
    });
    expect(result.user).not.toHaveProperty('passwordHash');
  });

  it('throws UnauthorizedException for wrong password or unknown user', async () => {
    const passwordHash = await bcrypt.hash('Password123!', 4);
    const findUnique = vi
      .fn()
      .mockResolvedValueOnce({ ...userRecord, passwordHash })
      .mockResolvedValueOnce(null);
    const service = new AuthService(
      { user: { findUnique } } as unknown as PrismaService,
      { signAsync: vi.fn() } as unknown as JwtService,
    );

    await expect(service.login('peserta', 'Salah123!')).rejects.toThrow(
      UnauthorizedException,
    );
    await expect(service.login('tidakada', 'Password123!')).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('throws ServiceUnavailableException when database fails on login', async () => {
    const findUnique = vi.fn().mockRejectedValue(new Error('offline'));
    const service = new AuthService(
      { user: { findUnique } } as unknown as PrismaService,
      { signAsync: vi.fn() } as unknown as JwtService,
    );

    await expect(service.login('peserta', 'Password123!')).rejects.toThrow(
      ServiceUnavailableException,
    );
  });

  it('returns user from me and throws UnauthorizedException when missing', async () => {
    const findUnique = vi
      .fn()
      .mockResolvedValueOnce(userRecord)
      .mockResolvedValueOnce(null);
    const service = new AuthService(
      { user: { findUnique } } as unknown as PrismaService,
      {} as JwtService,
    );

    await expect(service.me(userRecord.id)).resolves.toEqual(userRecord);
    await expect(service.me(userRecord.id)).rejects.toThrow(
      UnauthorizedException,
    );
  });
});

describe('JwtGuard and AdminGuard', () => {
  const jwt = new JwtService({
    secret: 'unit-test-secret',
    signOptions: { algorithm: 'HS256', expiresIn: '2h' },
    verifyOptions: { algorithms: ['HS256'] },
  });
  const jwtGuard = new JwtGuard(jwt);
  const adminGuard = new AdminGuard();

  it('accepts valid token and attaches request.user', async () => {
    const token = await jwt.signAsync({ sub: 'user-1', role: Role.USER });
    const request: Record<string, unknown> = {
      headers: { authorization: `Bearer ${token}` },
    };

    await expect(jwtGuard.canActivate(createContext(request))).resolves.toBe(
      true,
    );
    expect(request.user).toEqual({ sub: 'user-1', role: Role.USER });
  });

  it('rejects missing, invalid, and expired tokens with UnauthorizedException', async () => {
    const expiredToken = await jwt.signAsync(
      { sub: 'user-1', role: Role.USER },
      { expiresIn: -1 },
    );

    await expect(
      jwtGuard.canActivate(createContext({ headers: {} })),
    ).rejects.toThrow(UnauthorizedException);
    await expect(
      jwtGuard.canActivate(
        createContext({ headers: { authorization: 'Bearer bukan.token.jwt' } }),
      ),
    ).rejects.toThrow(UnauthorizedException);
    await expect(
      jwtGuard.canActivate(
        createContext({ headers: { authorization: `Bearer ${expiredToken}` } }),
      ),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('allows ADMIN and rejects USER with ForbiddenException', () => {
    expect(
      adminGuard.canActivate(
        createContext({ user: { sub: 'admin-1', role: Role.ADMIN } }),
      ),
    ).toBe(true);
    expect(() =>
      adminGuard.canActivate(
        createContext({ user: { sub: 'user-1', role: Role.USER } }),
      ),
    ).toThrow(ForbiddenException);
    expect(() => adminGuard.canActivate(createContext({}))).toThrow(
      UnauthorizedException,
    );
  });
});
