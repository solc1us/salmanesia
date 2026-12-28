import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

const registrationSelect = {
  id: true,
  eventId: true,
  ticketId: true,
  registeredAt: true,
  checkedInAt: true,
  user: { select: { name: true, email: true } },
} as const;

const jakartaDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

@Injectable()
export class RegistrationsService {
  constructor(private readonly prisma: PrismaService) {}

  async register(eventId: string, userId: string) {
    try {
      const registration = await this.withSerializableRetry(async (tx) => {
        const event = await tx.event.findUnique({
          where: { id: eventId },
          select: {
            date: true,
            capacity: true,
            _count: { select: { registrations: true } },
          },
        });
        if (!event) throw new NotFoundException('Event not found');

        const user = await tx.user.findUnique({
          where: { id: userId },
          select: { id: true },
        });
        if (!user) throw new UnauthorizedException('Account is unavailable');

        if (
          event.date.toISOString().slice(0, 10) < jakartaDate.format(new Date())
        ) {
          throw new ConflictException('Event date has passed');
        }

        const existing = await tx.registration.findUnique({
          where: { userId_eventId: { userId, eventId } },
          select: { id: true },
        });
        if (existing) {
          throw new ConflictException('Already registered for this event');
        }
        if (event._count.registrations >= event.capacity) {
          throw new ConflictException('Event is full');
        }

        return tx.registration.create({
          data: { userId, eventId },
          select: registrationSelect,
        });
      }, 'Registration conflicted with another request');
      return this.formatRegistration(registration);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Already registered for this event');
      }
      throw error;
    }
  }

  async findMyTickets(userId: string) {
    const registrations = await this.prisma.registration.findMany({
      where: { userId },
      orderBy: [{ registeredAt: 'desc' }, { id: 'desc' }],
      select: {
        ...registrationSelect,
        event: {
          select: {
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
          },
        },
      },
    });

    return registrations.map(({ event, ...registration }) => {
      const { date, startTime, _count, ...eventFields } = event;
      return {
        ...this.formatRegistration(registration),
        event: {
          ...eventFields,
          date: date.toISOString().slice(0, 10),
          startTime: startTime.toISOString().slice(11, 16),
          registeredCount: _count.registrations,
          remainingCapacity: event.capacity - _count.registrations,
        },
      };
    });
  }

  async cancel(id: string, userId: string) {
    const conflictMessage = 'Cancellation conflicted with another request';
    await this.withSerializableRetry(async (tx) => {
      const registration = await tx.registration.findUnique({
        where: { id, userId },
        select: {
          checkedInAt: true,
          event: { select: { date: true, startTime: true } },
        },
      });
      if (!registration) throw new NotFoundException('Registration not found');
      if (registration.checkedInAt !== null) {
        throw new ConflictException('Ticket is already checked in');
      }

      // Prisma represents the separate DATE and TIME columns as UTC components.
      // Interpret them as a wall-clock time in Jakarta (UTC+07:00).
      const { date, startTime } = registration.event;
      const startsAt = Date.parse(
        `${date.toISOString().slice(0, 10)}T${startTime.toISOString().slice(11, 19)}+07:00`,
      );
      if (Date.now() >= startsAt) {
        throw new ConflictException('Event has already started');
      }

      // Check-in updates the same row only while checkedInAt is null.
      const { count } = await tx.registration.deleteMany({
        where: { id, userId, checkedInAt: null },
      });
      if (count !== 1) throw new ConflictException(conflictMessage);
    }, conflictMessage);
  }

  private async withSerializableRetry<T>(
    operation: (tx: Prisma.TransactionClient) => Promise<T>,
    conflictMessage: string,
  ): Promise<T> {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await this.prisma.$transaction(operation, {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        });
      } catch (error) {
        if (
          !(error instanceof Prisma.PrismaClientKnownRequestError) ||
          error.code !== 'P2034'
        ) {
          throw error;
        }
      }
    }
    throw new ConflictException(conflictMessage);
  }

  private formatRegistration({
    user,
    registeredAt,
    checkedInAt,
    ...registration
  }: Prisma.RegistrationGetPayload<{ select: typeof registrationSelect }>) {
    return {
      ...registration,
      participantName: user.name,
      participantEmail: user.email,
      registeredAt: registeredAt.toISOString(),
      checkedInAt: checkedInAt?.toISOString() ?? null,
    };
  }
}
