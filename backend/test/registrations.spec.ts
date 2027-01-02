import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthenticatedRequest } from '../src/auth/jwt.guard.js';
import { Prisma } from '../src/generated/prisma/client.js';
import { Role } from '../src/generated/prisma/enums.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';
import {
  EventRegistrationParamsDto,
  RegistrationParamsDto,
} from '../src/registrations/registration-params.dto.js';
import { RegistrationsController } from '../src/registrations/registrations.controller.js';
import { RegistrationsService } from '../src/registrations/registrations.service.js';

const eventId = 'evt-001';
const id = '1507305a-26d6-49e1-ae24-637221d60880';
const ticketId = 'c366114c-aadb-4c98-a767-09c777abc109';
const userId = 'd452bead-14dd-4b27-b900-d4cf7ad6f4a0';
const otherUserId = '7e240104-a5f0-4c56-a1bf-23cdf0b40ee2';
const event = {
  id: eventId,
  title: 'Workshop React',
  description: 'Belajar dasar React.',
  category: 'Workshop',
  location: 'Aula Kampus',
  city: 'Jakarta',
  date: new Date('2026-11-20T00:00:00.000Z'),
  startTime: new Date('1970-01-01T10:00:00.000Z'),
  image: '',
  capacity: 3,
  _count: { registrations: 1 },
};
const registration = {
  id,
  eventId,
  ticketId,
  user: { name: 'Budi Santoso', email: 'budi@example.com' },
  registeredAt: new Date('2026-11-19T02:00:00.000Z'),
  checkedInAt: null,
};
const expectedRegistration = {
  id,
  eventId,
  ticketId,
  participantName: 'Budi Santoso',
  participantEmail: 'budi@example.com',
  registeredAt: '2026-11-19T02:00:00.000Z',
  checkedInAt: null,
};

function fixture() {
  const db = {
    event: { findUnique: vi.fn().mockResolvedValue(event) },
    user: { findUnique: vi.fn().mockResolvedValue({ id: userId }) },
    registration: {
      findUnique: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue(registration),
      findMany: vi.fn().mockResolvedValue([]),
      deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
  };
  const prisma = {
    ...db,
    $transaction: vi.fn((callback: (tx: typeof db) => Promise<unknown>) =>
      callback(db),
    ),
  };
  const service = new RegistrationsService(prisma as unknown as PrismaService);
  return { prisma, service, controller: new RegistrationsController(service) };
}

function prismaError(code: string) {
  return new Prisma.PrismaClientKnownRequestError('Mock Prisma error', {
    code,
    clientVersion: 'test',
  });
}

function adapterError(
  originalCode = '40001',
  kind = 'TransactionWriteConflict',
) {
  return Object.assign(
    new Error('Mock adapter error', { cause: { originalCode, kind } }),
    {
      name: 'DriverAdapterError',
    },
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-11-19T12:00:00.000Z'));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Registration', () => {
  it('registers using the verified user and returns the existing contract', async () => {
    const { prisma, controller } = fixture();
    const request = {
      user: { sub: userId, role: Role.USER },
      body: { userId: otherUserId, participantName: 'Nama palsu' },
    } as AuthenticatedRequest;
    await expect(
      controller.register({ id: eventId }, request),
    ).resolves.toEqual(expectedRegistration);
    expect(prisma.registration.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: { userId, eventId } }),
    );
    expect(prisma.$transaction).toHaveBeenCalledWith(expect.any(Function), {
      isolationLevel: 'Serializable',
    });
  });

  it('returns 404 for a missing event', async () => {
    const { prisma, service } = fixture();
    prisma.event.findUnique.mockResolvedValue(null);
    await expect(service.register(eventId, userId)).rejects.toMatchObject({
      status: 404,
    });
    expect(prisma.registration.create).not.toHaveBeenCalled();
  });

  it('returns 401 for an unavailable account', async () => {
    const { prisma, service } = fixture();
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(service.register(eventId, userId)).rejects.toMatchObject({
      status: 401,
    });
    expect(prisma.registration.create).not.toHaveBeenCalled();
  });

  it('rejects duplicate registration', async () => {
    const { prisma, service } = fixture();
    prisma.registration.findUnique.mockResolvedValue({ id });
    await expect(service.register(eventId, userId)).rejects.toMatchObject({
      status: 409,
      message: 'Already registered for this event',
    });
    expect(prisma.registration.create).not.toHaveBeenCalled();
  });

  it('maps a database uniqueness failure to 409', async () => {
    const { prisma, service } = fixture();
    prisma.registration.create.mockRejectedValue(prismaError('P2002'));
    await expect(service.register(eventId, userId)).rejects.toMatchObject({
      status: 409,
      message: 'Already registered for this event',
    });
    expect(prisma.$transaction).toHaveBeenCalledOnce();
  });

  it('rejects registration when the event is full', async () => {
    const { prisma, service } = fixture();
    prisma.event.findUnique.mockResolvedValue({ ...event, capacity: 1 });
    await expect(service.register(eventId, userId)).rejects.toMatchObject({
      status: 409,
      message: 'Event is full',
    });
    expect(prisma.registration.create).not.toHaveBeenCalled();
  });

  it('rejects registration at midnight the day after the event in Jakarta', async () => {
    vi.setSystemTime(new Date('2026-11-20T17:00:00.000Z'));
    const { prisma, service } = fixture();
    await expect(service.register(eventId, userId)).rejects.toMatchObject({
      status: 409,
      message: 'Event date has passed',
    });
    expect(prisma.registration.create).not.toHaveBeenCalled();
  });

  it('still allows registration just before midnight on the event date in Jakarta', async () => {
    vi.setSystemTime(new Date('2026-11-20T16:59:59.999Z'));
    const { service } = fixture();
    await expect(service.register(eventId, userId)).resolves.toEqual(
      expectedRegistration,
    );
  });

  it('retries a serialization failure and succeeds', async () => {
    const { prisma, service } = fixture();
    prisma.$transaction.mockRejectedValueOnce(prismaError('P2034'));
    await expect(service.register(eventId, userId)).resolves.toEqual(
      expectedRegistration,
    );
    expect(prisma.$transaction).toHaveBeenCalledTimes(2);
  });

  it('replays the whole transaction when the adapter rejects the commit', async () => {
    const { prisma, service } = fixture();
    const run = prisma.$transaction.getMockImplementation();
    if (!run) throw new Error('Missing transaction mock');
    prisma.$transaction.mockImplementationOnce(async (callback) => {
      await run(callback);
      throw adapterError();
    });
    await expect(service.register(eventId, userId)).resolves.toEqual(
      expectedRegistration,
    );
    expect(prisma.event.findUnique).toHaveBeenCalledTimes(2);
    expect(prisma.registration.create).toHaveBeenCalledTimes(2);
    expect(prisma.$transaction).toHaveBeenLastCalledWith(expect.any(Function), {
      isolationLevel: 'Serializable',
    });
  });

  it.each([{ kind: 'TransactionWriteConflict' }, { originalCode: '40001' }])(
    'recognizes a single adapter discriminator %j',
    async (cause) => {
      const { prisma, service } = fixture();
      prisma.$transaction.mockRejectedValueOnce(
        Object.assign(new Error('adapter', { cause }), {
          name: 'DriverAdapterError',
        }),
      );
      await expect(service.register(eventId, userId)).resolves.toEqual(
        expectedRegistration,
      );
      expect(prisma.$transaction).toHaveBeenCalledTimes(2);
    },
  );

  it('returns 409 after three adapter conflicts', async () => {
    const { prisma, service } = fixture();
    prisma.$transaction.mockRejectedValue(adapterError());
    await expect(service.register(eventId, userId)).rejects.toMatchObject({
      status: 409,
    });
    expect(prisma.$transaction).toHaveBeenCalledTimes(3);
  });

  it('reads capacity again when another transaction takes the final seat', async () => {
    const { prisma, service } = fixture();
    prisma.event.findUnique
      .mockResolvedValueOnce({ ...event, capacity: 2 })
      .mockResolvedValueOnce({
        ...event,
        capacity: 2,
        _count: { registrations: 2 },
      });
    prisma.registration.create.mockRejectedValueOnce(adapterError());
    await expect(service.register(eventId, userId)).rejects.toMatchObject({
      status: 409,
      message: 'Event is full',
    });
    expect(prisma.event.findUnique).toHaveBeenCalledTimes(2);
    expect(prisma.registration.create).toHaveBeenCalledOnce();
  });

  it.each([
    prismaError('P2024'),
    adapterError('23505', 'UniqueConstraintViolation'),
    adapterError('08006', 'Other'),
    new Error('TransactionWriteConflict'),
  ])('propagates unrelated failures without retrying: %s', async (error) => {
    const { prisma, service } = fixture();
    prisma.$transaction.mockRejectedValue(error);
    await expect(service.register(eventId, userId)).rejects.toBe(error);
    expect(prisma.$transaction).toHaveBeenCalledOnce();
  });

  it('returns 409 after three serialization failures', async () => {
    const { prisma, service } = fixture();
    prisma.$transaction.mockRejectedValue(prismaError('P2034'));
    await expect(service.register(eventId, userId)).rejects.toMatchObject({
      status: 409,
      message: 'Registration conflicted with another request',
    });
    expect(prisma.$transaction).toHaveBeenCalledTimes(3);
  });
});

describe('My Tickets', () => {
  it('filters by the JWT subject and includes event, capacity and attendance data', async () => {
    const { prisma, controller } = fixture();
    prisma.registration.findMany.mockImplementation(async ({ where }) =>
      where.userId === userId
        ? [
            {
              ...registration,
              event,
              checkedInAt: new Date('2026-11-20T03:30:00.000Z'),
            },
          ]
        : [{ ...registration, id: otherUserId, event }],
    );

    await expect(
      controller.findMyTickets({
        user: { sub: userId, role: Role.USER },
      } as AuthenticatedRequest),
    ).resolves.toEqual([
      {
        ...expectedRegistration,
        checkedInAt: '2026-11-20T03:30:00.000Z',
        event: {
          id: eventId,
          title: 'Workshop React',
          description: 'Belajar dasar React.',
          category: 'Workshop',
          location: 'Aula Kampus',
          city: 'Jakarta',
          date: '2026-11-20',
          startTime: '10:00',
          image: '',
          capacity: 3,
          registeredCount: 1,
          remainingCapacity: 2,
        },
      },
    ]);
    expect(prisma.registration.findMany).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        where: { userId },
        orderBy: [{ registeredAt: 'desc' }, { id: 'desc' }],
      }),
    );
  });

  it('returns an empty array when there are no tickets', async () => {
    const { service } = fixture();
    await expect(service.findMyTickets(userId)).resolves.toEqual([]);
  });
});

describe('Cancellation', () => {
  function cancellationFixture() {
    const test = fixture();
    test.prisma.registration.findUnique.mockResolvedValue({
      checkedInAt: null,
      event,
    });
    return test;
  }

  it('deletes the owned, unused registration and returns no data', async () => {
    const { prisma, controller } = cancellationFixture();
    await expect(
      controller.cancel({ id }, {
        user: { sub: userId, role: Role.USER },
      } as AuthenticatedRequest),
    ).resolves.toBeUndefined();
    expect(prisma.$transaction).toHaveBeenCalledWith(expect.any(Function), {
      isolationLevel: 'Serializable',
    });
    expect(prisma.registration.deleteMany).toHaveBeenCalledExactlyOnceWith({
      where: { id, userId, checkedInAt: null },
    });
  });

  it('returns 404 if the registration does not exist', async () => {
    const { prisma, service } = fixture();
    await expect(service.cancel(id, userId)).rejects.toMatchObject({
      status: 404,
    });
    expect(prisma.registration.deleteMany).not.toHaveBeenCalled();
  });

  it('returns the same 404 for another user’s registration', async () => {
    const { prisma, service } = fixture();
    prisma.registration.findUnique.mockImplementation(async ({ where }) =>
      where.userId === userId ? { checkedInAt: null, event } : null,
    );
    await expect(service.cancel(id, otherUserId)).rejects.toMatchObject({
      status: 404,
      message: 'Registration not found',
    });
    expect(prisma.registration.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id, userId: otherUserId } }),
    );
    expect(prisma.registration.deleteMany).not.toHaveBeenCalled();
  });

  it('returns 409 if the ticket has been checked in', async () => {
    const { prisma, service } = cancellationFixture();
    prisma.registration.findUnique.mockResolvedValue({
      checkedInAt: new Date(),
      event,
    });
    await expect(service.cancel(id, userId)).rejects.toMatchObject({
      status: 409,
      message: 'Ticket is already checked in',
    });
    expect(prisma.registration.deleteMany).not.toHaveBeenCalled();
  });

  it.each(['2026-11-20T03:00:00.000Z', '2026-11-20T03:01:00.000Z'])(
    'rejects cancellation at or after the Jakarta start (%s)',
    async (now) => {
      vi.setSystemTime(new Date(now));
      const { prisma, service } = cancellationFixture();
      await expect(service.cancel(id, userId)).rejects.toMatchObject({
        status: 409,
        message: 'Event has already started',
      });
      expect(prisma.registration.deleteMany).not.toHaveBeenCalled();
    },
  );

  it('allows cancellation immediately before the Jakarta start', async () => {
    vi.setSystemTime(new Date('2026-11-20T02:59:59.999Z'));
    const { service } = cancellationFixture();
    await expect(service.cancel(id, userId)).resolves.toBeUndefined();
  });

  it('returns 409 rather than deleting unconditionally if the conditional delete affects no rows', async () => {
    const { prisma, service } = cancellationFixture();
    prisma.registration.deleteMany.mockResolvedValue({ count: 0 });
    await expect(service.cancel(id, userId)).rejects.toMatchObject({
      status: 409,
    });
    expect(prisma.registration.deleteMany).toHaveBeenCalledOnce();
  });

  it.each([prismaError('P2034'), adapterError()])(
    'rechecks attendance after %s instead of deleting a checked-in ticket',
    async (error) => {
      const { prisma, service } = cancellationFixture();
      prisma.registration.deleteMany.mockRejectedValueOnce(error);
      prisma.registration.findUnique
        .mockResolvedValueOnce({ checkedInAt: null, event })
        .mockResolvedValueOnce({ checkedInAt: new Date(), event });
      await expect(service.cancel(id, userId)).rejects.toMatchObject({
        status: 409,
        message: 'Ticket is already checked in',
      });
      expect(prisma.$transaction).toHaveBeenCalledTimes(2);
      expect(prisma.registration.deleteMany).toHaveBeenCalledOnce();
    },
  );

  it('returns 409 if cancellation exhausts its retry budget', async () => {
    const { prisma, service } = cancellationFixture();
    prisma.$transaction.mockRejectedValue(prismaError('P2034'));
    await expect(service.cancel(id, userId)).rejects.toMatchObject({
      status: 409,
      message: 'Cancellation conflicted with another request',
    });
    expect(prisma.$transaction).toHaveBeenCalledTimes(3);
  });
});

describe('Authorization and validation', () => {
  const pipe = new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  });

  it('rejects ADMIN on all three endpoints before querying Prisma', () => {
    const { prisma, controller } = fixture();
    const request = {
      user: { sub: userId, role: Role.ADMIN },
    } as AuthenticatedRequest;
    expect(() => controller.register({ id: eventId }, request)).toThrow(
      expect.objectContaining({ status: 403 }),
    );
    expect(() => controller.findMyTickets(request)).toThrow(
      expect.objectContaining({ status: 403 }),
    );
    expect(() => controller.cancel({ id }, request)).toThrow(
      expect.objectContaining({ status: 403 }),
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(prisma.registration.findMany).not.toHaveBeenCalled();
  });

  it('accepts a seeded event ID but rejects a blank event ID', async () => {
    const validate = (id: string) =>
      pipe.transform(
        { id },
        { type: 'param', metatype: EventRegistrationParamsDto },
      );
    await expect(validate(eventId)).resolves.toMatchObject({ id: eventId });
    await expect(validate('   ')).rejects.toMatchObject({ status: 400 });
  });

  it('requires a UUID for cancellation', async () => {
    const validate = (id: string) =>
      pipe.transform(
        { id },
        { type: 'param', metatype: RegistrationParamsDto },
      );
    await expect(validate(id)).resolves.toMatchObject({ id });
    await expect(validate(eventId)).rejects.toMatchObject({ status: 400 });
  });
});
