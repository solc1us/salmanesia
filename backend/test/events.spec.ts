import 'reflect-metadata';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  ValidationPipe,
} from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CreateEventDto, UpdateEventDto } from '../src/events/event.dto.js';
import { FindEventsQueryDto } from '../src/events/find-events-query.dto.js';
import { EventsService } from '../src/events/events.service.js';
import { Prisma } from '../src/generated/prisma/client.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';

const validEvent = {
  title: 'Workshop React Dasar',
  category: 'Workshop',
  description: 'Belajar React melalui praktik.',
  location: 'Aula Utama',
  city: 'Bandung',
  date: '2027-05-10',
  startTime: '09:00',
  capacity: 25,
};

function eventRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'evt-001',
    title: validEvent.title,
    category: validEvent.category,
    description: validEvent.description,
    location: validEvent.location,
    city: validEvent.city,
    date: new Date('2027-05-10T00:00:00.000Z'),
    startTime: new Date('1970-01-01T09:00:00.000Z'),
    image: '',
    capacity: validEvent.capacity,
    _count: { registrations: 2 },
    ...overrides,
  };
}

describe('Event DTO validation', () => {
  const pipe = new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  const validateBody = (
    body: unknown,
    metatype: typeof CreateEventDto | typeof UpdateEventDto,
  ) => pipe.transform(body, { type: 'body', metatype });
  const validateQuery = (query: unknown) =>
    pipe.transform(query, { type: 'query', metatype: FindEventsQueryDto });

  it('accepts a complete event and an omitted optional image', async () => {
    await expect(
      validateBody(validEvent, CreateEventDto),
    ).resolves.toMatchObject(validEvent);
  });

  it.each([
    { ...validEvent, title: '   ' },
    { ...validEvent, date: '2027-02-30' },
    { ...validEvent, date: '2027-05-10T09:00:00Z' },
    { ...validEvent, startTime: '24:00' },
    { ...validEvent, capacity: 0 },
    { ...validEvent, capacity: '25' },
    { ...validEvent, image: 'javascript:alert(1)' },
    { ...validEvent, unexpected: true },
  ])('rejects invalid event body %j', async (body) => {
    await expect(validateBody(body, CreateEventDto)).rejects.toMatchObject({
      status: 400,
    });
  });

  it('accepts valid partial updates and rejects invalid query values', async () => {
    await expect(
      validateBody({ city: 'Bandung' }, UpdateEventDto),
    ).resolves.toMatchObject({ city: 'Bandung' });
    await expect(
      validateQuery({ search: ' React ', page: '2', limit: '10' }),
    ).resolves.toMatchObject({
      search: 'React',
      page: 2,
      limit: 10,
    });
  });

  it.each([
    { status: 'future' },
    { page: '0' },
    { page: 'two' },
    { limit: '51' },
    { category: 'Workshop', unsupported: 'value' },
  ])('rejects invalid list query %j', async (query) => {
    await expect(validateQuery(query)).rejects.toMatchObject({ status: 400 });
  });
});

describe('EventsService', () => {
  let service: EventsService;
  let eventModel: {
    findMany: ReturnType<typeof vi.fn>;
    findUnique: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
    count: ReturnType<typeof vi.fn>;
  };
  let transaction: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    eventModel = {
      findMany: vi.fn().mockResolvedValue([]),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn().mockResolvedValue(0),
    };
    transaction = vi.fn();
    service = new EventsService({
      event: eventModel,
      $transaction: transaction,
    } as unknown as PrismaService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const pipe = new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  const create = async (body: unknown) => {
    const dto: CreateEventDto = await pipe.transform(body, {
      type: 'body',
      metatype: CreateEventDto,
    });
    return service.create(dto);
  };
  const patch = async (body: unknown) => {
    const dto: UpdateEventDto = await pipe.transform(body, {
      type: 'body',
      metatype: UpdateEventDto,
    });
    return service.update('evt-001', dto);
  };

  it('defaults an omitted transformed image only on create', async () => {
    eventModel.create.mockResolvedValue(eventRow());
    await create(validEvent);
    expect(eventModel.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ image: '' }) }),
    );
    eventModel.update.mockResolvedValue(
      eventRow({ image: 'https://example.org/old.png' }),
    );
    await patch({ city: 'Depok' });
    expect(eventModel.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { city: 'Depok' } }),
    );
  });
  it.each(['', 'https://example.org/a.png', 'http://example.org/b.jpg'])(
    'writes explicit image %j',
    async (image) => {
      eventModel.create.mockResolvedValue(eventRow({ image }));
      eventModel.update.mockResolvedValue(eventRow({ image }));
      await create({ ...validEvent, image });
      await patch({ image });
      for (const write of [eventModel.create, eventModel.update])
        expect(write).toHaveBeenCalledWith(
          expect.objectContaining({ data: expect.objectContaining({ image }) }),
        );
    },
  );
  it.each([null, 42, 'invalid', 'ftp://example.org/a'])(
    'rejects image %j before writing',
    async (image) => {
      await expect(create({ ...validEvent, image })).rejects.toMatchObject({
        status: 400,
      });
      await expect(patch({ image })).rejects.toMatchObject({ status: 400 });
      expect(eventModel.create).not.toHaveBeenCalled();
      expect(eventModel.update).not.toHaveBeenCalled();
    },
  );
  const conflict = Object.assign(
    new Error('commit', {
      cause: { kind: 'TransactionWriteConflict', originalCode: '40001' },
    }),
    { name: 'DriverAdapterError' },
  );
  it.each([
    conflict,
    new Prisma.PrismaClientKnownRequestError('commit', {
      code: 'P2034',
      clientVersion: 'test',
    }),
  ])('retries a serializable capacity change after %s', async (error) => {
    transaction
      .mockRejectedValueOnce(error)
      .mockResolvedValueOnce(eventRow({ capacity: 4 }));
    await expect(patch({ capacity: 4 })).resolves.toMatchObject({
      capacity: 4,
    });
    expect(transaction).toHaveBeenCalledTimes(2);
    expect(transaction).toHaveBeenLastCalledWith(expect.any(Function), {
      isolationLevel: 'Serializable',
    });
  });

  it('rechecks participant count when retrying capacity updates', async () => {
    transaction.mockImplementation(
      (work: (tx: { event: typeof eventModel }) => Promise<unknown>) =>
        work({ event: eventModel }),
    );
    eventModel.findUnique
      .mockResolvedValueOnce(eventRow())
      .mockResolvedValueOnce(eventRow({ _count: { registrations: 3 } }));
    eventModel.update.mockRejectedValueOnce(conflict);
    await expect(patch({ capacity: 2 })).rejects.toMatchObject({
      status: 409,
      message: 'Capacity cannot be below the number of registrations',
    });
    expect(eventModel.findUnique).toHaveBeenCalledTimes(2);
    expect(eventModel.update).toHaveBeenCalledOnce();
  });
  it('limits capacity retries and does not retry unrelated failures', async () => {
    transaction.mockRejectedValue(conflict);
    await expect(patch({ capacity: 4 })).rejects.toMatchObject({ status: 409 });
    expect(transaction).toHaveBeenCalledTimes(3);
    const offline = new Error('offline');
    transaction.mockRejectedValue(offline);
    await expect(patch({ capacity: 4 })).rejects.toBe(offline);
    expect(transaction).toHaveBeenCalledTimes(4);
  });

  it('creates an event and formats date, time, and capacity counts', async () => {
    eventModel.create.mockResolvedValue(eventRow());

    await expect(service.create(validEvent)).resolves.toMatchObject({
      id: 'evt-001',
      date: '2027-05-10',
      startTime: '09:00',
      registeredCount: 2,
      remainingCapacity: 23,
    });
    expect(eventModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          image: '',
          date: new Date('2027-05-10T00:00:00.000Z'),
          startTime: new Date('1970-01-01T09:00:00.000Z'),
        }),
      }),
    );
  });

  it('finds one event and reports when the event does not exist', async () => {
    eventModel.findUnique
      .mockResolvedValueOnce(eventRow())
      .mockResolvedValueOnce(null);

    await expect(service.findOne('evt-001')).resolves.toMatchObject({
      id: 'evt-001',
    });
    await expect(service.findOne('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('updates event fields and prevents capacity below registrations', async () => {
    eventModel.update.mockResolvedValue(
      eventRow({ title: 'Updated workshop' }),
    );
    await expect(
      service.update('evt-001', { title: 'Updated workshop' }),
    ).resolves.toMatchObject({
      title: 'Updated workshop',
    });

    const tx = { event: eventModel };
    transaction.mockImplementation(
      async (callback: (client: typeof tx) => Promise<unknown>) => callback(tx),
    );
    eventModel.findUnique.mockResolvedValue({ _count: { registrations: 3 } });
    await expect(
      service.update('evt-001', { capacity: 2 }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(eventModel.update).toHaveBeenCalledOnce();
  });

  it('deletes an event', async () => {
    eventModel.delete.mockResolvedValue({ id: 'evt-001' });
    await expect(service.remove('evt-001')).resolves.toBeUndefined();
    expect(eventModel.delete).toHaveBeenCalledWith({
      where: { id: 'evt-001' },
      select: { id: true },
    });
  });

  it('filters title, category, and city while keeping an array without pagination', async () => {
    eventModel.findMany.mockResolvedValue([eventRow()]);

    const result = await service.findAll({
      search: 'React',
      category: 'Workshop',
      city: 'Bandung',
    });

    expect(Array.isArray(result)).toBe(true);
    expect(eventModel.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          title: { contains: 'React', mode: 'insensitive' },
          category: { equals: 'Workshop', mode: 'insensitive' },
          city: { equals: 'Bandung', mode: 'insensitive' },
        },
      }),
    );
    expect(eventModel.count).not.toHaveBeenCalled();
  });

  it.each([
    ['upcoming', { gte: new Date('2027-01-02T00:00:00.000Z') }],
    ['past', { lt: new Date('2027-01-02T00:00:00.000Z') }],
  ] as const)(
    'filters %s events by the Asia/Jakarta date',
    async (status, dateFilter) => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2027-01-01T17:30:00.000Z'));

      await service.findAll({ status });

      expect(eventModel.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { date: dateFilter } }),
      );
    },
  );

  it('returns a filtered page and total count after filtering', async () => {
    eventModel.findMany.mockResolvedValue([eventRow()]);
    eventModel.count.mockResolvedValue(13);

    await expect(
      service.findAll({ search: 'React', page: 2, limit: 3 }),
    ).resolves.toMatchObject({
      items: [{ id: 'evt-001' }],
      page: 2,
      limit: 3,
      total: 13,
    });
    expect(eventModel.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 3,
        take: 3,
        where: { title: { contains: 'React', mode: 'insensitive' } },
      }),
    );
    expect(eventModel.count).toHaveBeenCalledWith({
      where: { title: { contains: 'React', mode: 'insensitive' } },
    });
  });

  it('applies defaults when either pagination parameter is present', async () => {
    await service.findAll({ limit: 10 });
    expect(eventModel.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({ skip: 0, take: 10 }),
    );

    await service.findAll({ page: 2 });
    expect(eventModel.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({ skip: 8, take: 8 }),
    );
  });

  it('rejects a page whose offset is not a safe integer', async () => {
    await expect(
      service.findAll({ page: Number.MAX_SAFE_INTEGER, limit: 50 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
