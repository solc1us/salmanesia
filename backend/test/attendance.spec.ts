import 'reflect-metadata';
import { type ExecutionContext, ValidationPipe } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants.js';
import { JwtService } from '@nestjs/jwt';
import { describe, expect, it, vi } from 'vitest';
import { AttendanceController } from '../src/attendance/attendance.controller.js';
import { AttendanceService } from '../src/attendance/attendance.service.js';
import { CheckInDto } from '../src/attendance/check-in.dto.js';
import { AdminGuard } from '../src/auth/admin.guard.js';
import { JwtGuard } from '../src/auth/jwt.guard.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';

const eventId = 'evt-001';
const ticketId = 'c366114c-aadb-4c98-a767-09c777abc109';
const checkedAt = new Date('2027-03-10T03:05:00.000Z');
const participant = {
  id: '1507305a-26d6-49e1-ae24-637221d60880',
  eventId,
  ticketId,
  user: { name: 'Peserta Uji', email: 'peserta@example.com' },
  registeredAt: new Date('2027-03-09T02:00:00.000Z'),
  checkedInAt: null as Date | null,
};
const participantDto = {
  id: participant.id,
  eventId,
  ticketId,
  participantName: 'Peserta Uji',
  participantEmail: 'peserta@example.com',
  registeredAt: '2027-03-09T02:00:00.000Z',
  checkedInAt: null,
};

function fixture() {
  const prisma = {
    event: {
      findUnique: vi.fn().mockResolvedValue({ registrations: [] }),
      findMany: vi.fn().mockResolvedValue([]),
    },
    registration: {
      updateManyAndReturn: vi.fn().mockResolvedValue([]),
      findUnique: vi.fn().mockResolvedValue(null),
      groupBy: vi.fn().mockResolvedValue([]),
      update: vi.fn(),
    },
    $transaction: vi.fn(<T extends unknown[]>(queries: T) =>
      Promise.all(queries),
    ),
  };
  const service = new AttendanceService(prisma as unknown as PrismaService);
  return { prisma, service };
}

describe('Participants', () => {
  it('returns only event participants in the registration response shape', async () => {
    const { prisma, service } = fixture();
    const checkedIn = {
      ...participant,
      id: 'second-registration',
      checkedInAt: checkedAt,
    };
    prisma.event.findUnique.mockResolvedValue({
      registrations: [participant, checkedIn],
    });

    await expect(service.findParticipants(eventId)).resolves.toEqual([
      participantDto,
      {
        ...participantDto,
        id: checkedIn.id,
        checkedInAt: '2027-03-10T03:05:00.000Z',
      },
    ]);
    expect(prisma.event.findUnique).toHaveBeenCalledWith({
      where: { id: eventId },
      select: {
        registrations: {
          select: expect.objectContaining({
            user: { select: { name: true, email: true } },
          }),
        },
      },
    });
  });

  it('returns [] when an existing event has no registrations', async () => {
    const { service } = fixture();
    await expect(service.findParticipants(eventId)).resolves.toEqual([]);
  });

  it('returns 404 for a missing event', async () => {
    const { prisma, service } = fixture();
    prisma.event.findUnique.mockResolvedValue(null);
    await expect(service.findParticipants(eventId)).rejects.toMatchObject({
      status: 404,
    });
  });
});

describe('Check-in', () => {
  it('returns the checked-in participant after one guarded update', async () => {
    const { prisma, service } = fixture();
    prisma.registration.updateManyAndReturn.mockResolvedValue([
      { ...participant, checkedInAt: checkedAt },
    ]);

    await expect(service.checkIn(eventId, ticketId)).resolves.toEqual({
      ...participantDto,
      checkedInAt: '2027-03-10T03:05:00.000Z',
    });
    expect(
      prisma.registration.updateManyAndReturn,
    ).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        where: { ticketId, eventId, checkedInAt: null },
        data: { checkedInAt: expect.any(Date) },
      }),
    );
    expect(prisma.registration.findUnique).not.toHaveBeenCalled();
    expect(prisma.registration.update).not.toHaveBeenCalled();
  });

  it('rejects an invalid ticket before touching the database', async () => {
    const { prisma, service } = fixture();
    await expect(service.checkIn(eventId, 'not-a-uuid')).rejects.toMatchObject({
      status: 400,
    });
    expect(prisma.registration.updateManyAndReturn).not.toHaveBeenCalled();
  });

  it.each([
    ['unknown', undefined],
    [
      'wrong event (even if previously checked in)',
      { ...participant, eventId: 'evt-002', checkedInAt: checkedAt },
    ],
    ['cancelled (row removed)', { ...participant, cancelled: true }],
  ] satisfies [
    string,
    (typeof participant & { cancelled?: boolean }) | undefined,
  ][])(
    'returns 404 for a %s ticket and does not fall back to an unconditional update',
    async (_scenario, row) => {
      const { prisma, service } = fixture();
      const persisted = row && !('cancelled' in row) ? row : undefined;
      prisma.registration.updateManyAndReturn.mockImplementation(
        async ({ where }) =>
          persisted &&
          persisted.ticketId === where.ticketId &&
          persisted.eventId === where.eventId &&
          persisted.checkedInAt === where.checkedInAt
            ? [persisted]
            : [],
      );
      prisma.registration.findUnique.mockImplementation(async ({ where }) =>
        persisted &&
        persisted.ticketId === where.ticketId &&
        persisted.eventId === where.eventId &&
        persisted.checkedInAt
          ? { id: persisted.id }
          : null,
      );

      await expect(service.checkIn(eventId, ticketId)).rejects.toMatchObject({
        status: 404,
      });
      expect(prisma.registration.updateManyAndReturn).toHaveBeenCalledOnce();
      expect(prisma.registration.update).not.toHaveBeenCalled();
    },
  );

  it('returns 409 when an update misses a ticket already checked in for this event', async () => {
    const { prisma, service } = fixture();
    prisma.registration.findUnique.mockResolvedValue({ id: participant.id });
    await expect(service.checkIn(eventId, ticketId)).rejects.toMatchObject({
      status: 409,
    });
    expect(prisma.registration.findUnique).toHaveBeenCalledWith({
      where: { ticketId, eventId, checkedInAt: { not: null } },
      select: { id: true },
    });
    expect(prisma.registration.update).not.toHaveBeenCalled();
  });

  it('validates the HTTP payload without allowing client-supplied attendance fields', async () => {
    const pipe = new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    });
    const validate = (body: unknown) =>
      pipe.transform(body, { type: 'body', metatype: CheckInDto });
    await expect(validate({ ticketId })).resolves.toEqual({ ticketId });
    await expect(
      validate({ ticketId, checkedInAt: '2027-03-10T03:05:00.000Z' }),
    ).rejects.toMatchObject({ status: 400 });
  });
});

describe('Attendance statistics', () => {
  it('returns zero totals and an empty perEvent list for an empty database', async () => {
    const { service } = fixture();
    await expect(service.getStats()).resolves.toEqual({
      totalEvents: 0,
      totalRegistrations: 0,
      totalCheckedIn: 0,
      perEvent: [],
    });
  });

  it('joins aggregate counts by ID and retains events without registrations', async () => {
    const { prisma, service } = fixture();
    prisma.event.findMany.mockResolvedValue([
      { id: eventId },
      { id: 'evt-002' },
      { id: 'evt-003' },
    ]);
    prisma.registration.groupBy.mockResolvedValue([
      { eventId: 'evt-003', _count: { _all: 2, checkedInAt: 0 } },
      { eventId, _count: { _all: 5, checkedInAt: 3 } },
    ]);

    await expect(service.getStats()).resolves.toEqual({
      totalEvents: 3,
      totalRegistrations: 7,
      totalCheckedIn: 3,
      perEvent: [
        { eventId, registeredCount: 5, checkedInCount: 3 },
        { eventId: 'evt-002', registeredCount: 0, checkedInCount: 0 },
        { eventId: 'evt-003', registeredCount: 2, checkedInCount: 0 },
      ],
    });
    expect(prisma.registration.groupBy).toHaveBeenCalledExactlyOnceWith({
      by: ['eventId'],
      _count: { _all: true, checkedInAt: true },
    });
    expect(prisma.$transaction).toHaveBeenCalledWith(
      [
        prisma.event.findMany.mock.results[0].value,
        prisma.registration.groupBy.mock.results[0].value,
      ],
      { isolationLevel: 'RepeatableRead' },
    );
  });
});

describe('Attendance authorization', () => {
  const jwt = new JwtService({ secret: 'unit-test-only' });

  async function authorize(role?: 'USER' | 'ADMIN') {
    const token =
      role && jwt.sign({ sub: 'test-account', role }, { expiresIn: '1m' });
    const request = {
      headers: token ? { authorization: `Bearer ${token}` } : {},
    };
    const context = {
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;
    const guards = [new JwtGuard(jwt), new AdminGuard()];
    expect(Reflect.getMetadata(GUARDS_METADATA, AttendanceController)).toEqual([
      JwtGuard,
      AdminGuard,
    ]);
    for (const guard of guards) await guard.canActivate(context);
    return true;
  }

  it.each([
    [undefined, 401],
    ['USER', 403],
  ] as const)('rejects role %s with %s', async (role, status) => {
    await expect(authorize(role)).rejects.toMatchObject({ status });
  });

  it('permits ADMIN after JWT verification', async () => {
    await expect(authorize('ADMIN')).resolves.toBe(true);
  });
});
