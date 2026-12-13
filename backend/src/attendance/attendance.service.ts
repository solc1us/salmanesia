import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

const registrationSelect = {
  id: true,
  eventId: true,
  ticketId: true,
  registeredAt: true,
  checkedInAt: true,
  user: { select: { name: true, email: true } },
} as const;

const ticketIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class AttendanceService {
  constructor(private readonly prisma: PrismaService) {}

  async findParticipants(eventId: string) {
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
      select: { registrations: { select: registrationSelect } },
    });
    if (!event) throw new NotFoundException('Event not found');
    return event.registrations.map((registration) =>
      this.formatRegistration(registration),
    );
  }

  async checkIn(eventId: string, ticketId: unknown) {
    if (
      typeof ticketId !== 'string' ||
      ticketId.length !== 36 ||
      !ticketIdPattern.test(ticketId)
    ) {
      throw new BadRequestException('ticketId must be a valid UUID');
    }

    const [updated] = await this.prisma.registration.updateManyAndReturn({
      where: { ticketId, eventId, checkedInAt: null },
      data: { checkedInAt: new Date() },
      select: registrationSelect,
    });
    if (updated) return this.formatRegistration(updated);

    const checkedIn = await this.prisma.registration.findUnique({
      where: { ticketId, eventId, checkedInAt: { not: null } },
      select: { id: true },
    });
    if (checkedIn) throw new ConflictException('Ticket is already checked in');
    throw new NotFoundException('Ticket not found for this event');
  }

  async getStats() {
    const counts = await Promise.all([
      this.prisma.event.count(),
      this.prisma.registration.count(),
      this.prisma.registration.count({ where: { checkedInAt: { not: null } } }),
    ]);
    const [totalEvents, totalRegistrations, totalCheckedIn] = counts;
    return { totalEvents, totalRegistrations, totalCheckedIn };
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
