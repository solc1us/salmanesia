import 'dotenv/config';
import { ConfigService } from '@nestjs/config';
import bcrypt from 'bcrypt';
import { readFileSync } from 'node:fs';
import { Role } from '../src/generated/prisma/enums.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

type MockData = {
  events: {
    id: string;
    title: string;
    category: string;
    description: string;
    location: string;
    city: string;
    date: string;
    startTime: string;
    image: string;
    capacity: number;
  }[];
  registrations: {
    eventId: string;
    participantName: string;
    participantEmail: string;
    registeredAt: string;
    checkedInAt: string | null;
  }[];
};

async function seed() {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const userPassword = process.env.SEED_USER_PASSWORD;
  if (
    !adminPassword?.trim() ||
    !userPassword?.trim() ||
    Buffer.byteLength(adminPassword, 'utf8') > 72 ||
    Buffer.byteLength(userPassword, 'utf8') > 72
  ) {
    console.error(
      'Set both seed passwords to nonblank values of at most 72 UTF-8 bytes.',
    );
    process.exitCode = 1;
    return;
  }

  const mock = JSON.parse(
    readFileSync(
      new URL('../../frontend/public/mock/data.json', import.meta.url),
      'utf8',
    ),
  ) as MockData;
  const [adminHash, userHash] = await Promise.all([
    bcrypt.hash(adminPassword, 12),
    bcrypt.hash(userPassword, 12),
  ]);
  const prisma = new PrismaService(new ConfigService());

  try {
    await prisma.$transaction(
      async (tx) => {
        const admin =
          (await tx.user.findUnique({
            where: { username: 'admin' },
          })) ??
          (await tx.user.create({
            data: {
              name: 'Salmanesia Admin',
              username: 'admin',
              email: 'admin@example.com',
              passwordHash: adminHash,
              role: Role.ADMIN,
            },
          }));
        if (admin.role !== Role.ADMIN) {
          throw new Error(
            'Seed admin username is already in use by an attendee',
          );
        }

        for (const event of mock.events) {
          if (!Number.isInteger(event.capacity) || event.capacity <= 0) {
            throw new Error('Demo event capacity must be a positive integer');
          }
        }
        await tx.event.createMany({
          data: mock.events.map((event) => ({
            ...event,
            date: new Date(`${event.date}T00:00:00Z`),
            startTime: new Date(`1970-01-01T${event.startTime}:00Z`),
          })),
          skipDuplicates: true,
        });

        for (const registration of mock.registrations) {
          const email = registration.participantEmail.trim().toLowerCase();
          const user =
            (await tx.user.findUnique({
              where: { email },
            })) ??
            (await tx.user.create({
              data: {
                name: registration.participantName.trim(),
                username: email.split('@')[0],
                email,
                passwordHash: userHash,
              },
            }));
          if (user.role !== Role.USER) {
            throw new Error(
              'Demo attendee email is already in use by an admin',
            );
          }
          const { eventId, registeredAt, checkedInAt } = registration;
          await tx.registration.createMany({
            data: {
              userId: user.id,
              eventId,
              registeredAt: new Date(registeredAt),
              checkedInAt: checkedInAt ? new Date(checkedInAt) : null,
            },
            skipDuplicates: true,
          });
        }
      },
      { timeout: 30_000 },
    );
    console.log('Demo data is ready.');
  } finally {
    await prisma.$disconnect();
  }
}

void seed().catch(() => {
  console.error(
    'Seed failed. Check DATABASE_URL, the schema, and demo account conflicts.',
  );
  process.exitCode = 1;
});
