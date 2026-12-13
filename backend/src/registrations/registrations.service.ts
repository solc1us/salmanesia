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
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const registration = await this.prisma.$transaction(
          async (tx) => {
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
            if (!user)
              throw new UnauthorizedException('Account is unavailable');

            if (event.date.toISOString().slice(0, 10) < jakartaDate.format()) {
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
          },
          { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
        );
        return this.formatRegistration(registration);
      } catch (error) {
        if (!(error instanceof Prisma.PrismaClientKnownRequestError)) {
          throw error;
        }
        if (error.code === 'P2002') {
          throw new ConflictException('Already registered for this event');
        }
        if (error.code !== 'P2034') throw error;
      }
    }

    throw new ConflictException('Registration conflicted with another request');
  }

  async findMyTickets(userId: string) {
    const registrations = await this.prisma.registration.findMany({
      where: { userId },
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
