import 'reflect-metadata';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConfigService } from '@nestjs/config';
import { ServiceUnavailableException, ValidationPipe } from '@nestjs/common';
import { AppController } from '../src/app.controller.js';
import { CheckInDto } from '../src/attendance/check-in.dto.js';
import { ChatService } from '../src/chat/chat.service.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';

afterEach(() => vi.unstubAllGlobals());

describe('Health', () => {
  it('checks the database', async () => {
    const prisma = { $queryRaw: vi.fn().mockResolvedValue([{ ok: 1 }]) };
    const controller = new AppController(prisma as unknown as PrismaService);
    await expect(controller.health()).resolves.toEqual({ status: 'ok' });
    expect(prisma.$queryRaw).toHaveBeenCalledOnce();
  });

  it('does not return the database error to callers', async () => {
    const prisma = {
      $queryRaw: vi.fn().mockRejectedValue(new Error('offline')),
    };
    const controller = new AppController(prisma as unknown as PrismaService);
    await expect(controller.health()).rejects.toThrow(
      ServiceUnavailableException,
    );
  });
});

describe('Check-in DTO', () => {
  const pipe = new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  const validate = (body: unknown) =>
    pipe.transform(body, { type: 'body', metatype: CheckInDto });
  const ticketId = 'c366114c-aadb-4c98-a767-09c777abc109';
  it('accepts a ticket UUID', async () => {
    await expect(validate({ ticketId })).resolves.toMatchObject({ ticketId });
  });
  it.each([{}, { ticketId: 'invalid' }, { ticketId, role: 'ADMIN' }])(
    'rejects %j',
    async (body) => {
      await expect(validate(body)).rejects.toMatchObject({ status: 400 });
    },
  );
});

it('uses mock events and mock Groq without any live connection', async () => {
  const prisma = { event: { findMany: vi.fn().mockResolvedValue([]) } };
  const config = new ConfigService({
    GROQ_API_KEY: 'unit-test',
    GROQ_MODEL: 'mock',
  });
  const chat = new ChatService(prisma as unknown as PrismaService, config);
  const fetchMock = vi.fn().mockResolvedValue(
    Response.json({
      choices: [{ message: { content: 'Belum ada event.' } }],
    }),
  );
  vi.stubGlobal('fetch', fetchMock);
  await expect(
    chat.ask('test-user', { message: 'Event hari ini?' }),
  ).resolves.toEqual({ reply: 'Belum ada event.' });
  expect(fetchMock).toHaveBeenCalledOnce();
});
