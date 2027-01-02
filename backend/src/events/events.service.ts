import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { isSerializationConflict } from '../prisma/serialization-conflict.js';
import type { CreateEventDto, UpdateEventDto } from './event.dto.js';
import type { FindEventsQueryDto } from './find-events-query.dto.js';

const eventSelect = {
  id: true,
  title: true,
  category: true,
  description: true,
  location: true,
  city: true,
  date: true,
  startTime: true,
  image: true,
  capacity: true,
  _count: { select: { registrations: true } },
} as const;

const requiredFields = [
  'title',
  'category',
  'description',
  'location',
  'city',
  'date',
  'startTime',
  'capacity',
];

function getJakartaTodayAsUtcDate() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const part = (type: string) =>
    parts.find((item) => item.type === type)?.value;
  const year = Number(part('year'));
  const month = Number(part('month'));
  const day = Number(part('day'));
  return new Date(Date.UTC(year, month - 1, day));
}

@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: FindEventsQueryDto = {}) {
    const where: Prisma.EventWhereInput = {};
    if (query.search) {
      where.title = { contains: query.search, mode: 'insensitive' };
    }
    if (query.category) {
      where.category = { equals: query.category, mode: 'insensitive' };
    }
    if (query.city) {
      where.city = { equals: query.city, mode: 'insensitive' };
    }
    if (query.status) {
      const today = getJakartaTodayAsUtcDate();
      where.date = query.status === 'upcoming' ? { gte: today } : { lt: today };
    }

    const orderBy: Prisma.EventOrderByWithRelationInput[] = [
      { date: 'asc' },
      { startTime: 'asc' },
      { id: 'asc' },
    ];
    const paginationRequested =
      query.page !== undefined || query.limit !== undefined;

    if (!paginationRequested) {
      const events = await this.prisma.event.findMany({
        where,
        orderBy,
        select: eventSelect,
      });
      return events.map((event) => this.formatEvent(event));
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 8;
    const skip = (page - 1) * limit;
    if (!Number.isSafeInteger(skip)) {
      throw new BadRequestException('page is too large');
    }

    const [events, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        select: eventSelect,
      }),
      this.prisma.event.count({ where }),
    ]);

    return {
      items: events.map((event) => this.formatEvent(event)),
      page,
      limit,
      total,
    };
  }

  async findOne(id: string) {
    const event = await this.prisma.event.findUnique({
      where: { id },
      select: eventSelect,
    });
    if (!event) throw new NotFoundException('Event not found');
    return this.formatEvent(event);
  }

  async create(body: CreateEventDto) {
    const data = this.validateEvent(body, false);
    const event = await this.prisma.event.create({
      data: { image: '', ...data },
      select: eventSelect,
    });
    return this.formatEvent(event);
  }

  async update(id: string, body: UpdateEventDto) {
    const data = this.validateEvent(body, true);
    const { capacity } = data;
    const query = { where: { id }, data, select: eventSelect };

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        if (capacity === undefined) {
          return this.formatEvent(await this.prisma.event.update(query));
        }

        const event = await this.prisma.$transaction(
          async (tx) => {
            const existing = await tx.event.findUnique({
              where: { id },
              select: { _count: eventSelect._count },
            });
            if (!existing) throw new NotFoundException('Event not found');
            if (capacity < existing._count.registrations) {
              throw new ConflictException(
                'Capacity cannot be below the number of registrations',
              );
            }
            return tx.event.update(query);
          },
          { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
        );
        return this.formatEvent(event);
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2025'
        ) {
          throw new NotFoundException('Event not found');
        }
        if (capacity === undefined || !isSerializationConflict(error))
          throw error;
      }
    }

    throw new ConflictException(
      'Capacity update conflicted with another request',
    );
  }

  async remove(id: string) {
    try {
      await this.prisma.event.delete({ where: { id }, select: { id: true } });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('Event not found');
      }
      throw error;
    }
  }

  private validateEvent(body: unknown, partial: false): Prisma.EventCreateInput;
  private validateEvent(
    body: unknown,
    partial: true,
  ): Partial<Prisma.EventCreateInput>;
  private validateEvent(body: unknown, partial: boolean) {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      throw new BadRequestException('Event data must be an object');
    }
    if (!partial) {
      const missingField = requiredFields.find(
        (field) => !Object.hasOwn(body, field),
      );
      if (missingField) {
        throw new BadRequestException(`${missingField} is required`);
      }
    }

    const data: Partial<Prisma.EventCreateInput> = {};
    for (const [field, value] of Object.entries(
      body as Record<string, unknown>,
    )) {
      switch (field) {
        case 'title':
        case 'category':
        case 'description':
        case 'location':
        case 'city':
          if (typeof value !== 'string' || !value.trim()) {
            throw new BadRequestException(`${field} must be a nonempty string`);
          }
          data[field] = value.trim();
          break;
        case 'date': {
          if (
            typeof value !== 'string' ||
            !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
            value.startsWith('0000')
          ) {
            throw new BadRequestException('date must be a valid YYYY-MM-DD');
          }
          const date = new Date(`${value}T00:00:00Z`);
          if (
            !Number.isFinite(date.getTime()) ||
            date.toISOString().slice(0, 10) !== value
          ) {
            throw new BadRequestException('date must be a valid YYYY-MM-DD');
          }
          data.date = date;
          break;
        }
        case 'startTime':
          if (
            typeof value !== 'string' ||
            value.length !== 5 ||
            !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)
          ) {
            throw new BadRequestException('startTime must use HH:mm');
          }
          data.startTime = new Date(`1970-01-01T${value}:00Z`);
          break;
        case 'image':
          // A transformed DTO may own an undefined field even when JSON omitted it.
          if (value === undefined) break;
          if (typeof value !== 'string') {
            throw new BadRequestException('image must be a string');
          }
          data.image = value;
          break;
        case 'capacity':
          if (
            typeof value !== 'number' ||
            !Number.isInteger(value) ||
            value < 1 ||
            value > 2_147_483_647
          ) {
            throw new BadRequestException(
              'capacity must be an integer between 1 and 2147483647',
            );
          }
          data.capacity = value;
          break;
        default:
          throw new BadRequestException(`Unsupported event field: ${field}`);
      }
    }
    return data;
  }

  private formatEvent({
    date,
    startTime,
    _count,
    ...event
  }: Prisma.EventGetPayload<{ select: typeof eventSelect }>) {
    return {
      ...event,
      date: date.toISOString().slice(0, 10),
      startTime: startTime.toISOString().slice(11, 16),
      registeredCount: _count.registrations,
      remainingCapacity: event.capacity - _count.registrations,
    };
  }
}
