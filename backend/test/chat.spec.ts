import 'reflect-metadata';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type ExecutionContext, ValidationPipe } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants.js';
import { ConfigService } from '@nestjs/config';
import { AdminGuard } from '../src/auth/admin.guard.js';
import { JwtGuard } from '../src/auth/jwt.guard.js';
import { ChatController } from '../src/chat/chat.controller.js';
import { ChatDto, GenerateDescriptionDto } from '../src/chat/chat.dto.js';
import { ChatService } from '../src/chat/chat.service.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';

afterEach(() => vi.unstubAllGlobals());

const draft = {
  title: 'Workshop React',
  category: 'Workshop',
  location: 'Aula',
  points: 'Komponen dan state',
};
const pipe = new ValidationPipe({
  transform: true,
  whitelist: true,
  forbidNonWhitelisted: true,
});
function validate(
  body: unknown,
  metatype: typeof ChatDto | typeof GenerateDescriptionDto = ChatDto,
) {
  return pipe.transform(body, { type: 'body', metatype });
}

function setup() {
  const findMany = vi.fn().mockResolvedValue([]);
  const prisma = { event: { findMany } } as unknown as PrismaService;
  const config = new ConfigService({
    GROQ_API_KEY: 'unit-test',
    GROQ_MODEL: 'mock',
  });
  const service = new ChatService(prisma, config);
  const fetchMock = vi.fn().mockImplementation(async () =>
    Response.json({ choices: [{ message: { content: 'Contoh jawaban.' } }] }),
  );
  vi.stubGlobal('fetch', fetchMock);
  return { service, fetchMock, findMany };
}

describe('Salma AI input', () => {
  it('accepts a message with ten history entries', async () => {
    const body = {
      message: 'a'.repeat(1000),
      history: Array(10).fill({ role: 'user', content: 'Apa jadwalnya?' }),
    };
    await expect(validate(body)).resolves.toMatchObject(body);
  });

  it.each([
    {},
    { message: '   ' },
    { message: 'a'.repeat(1001) },
    { message: 'Hai', history: null },
    { message: 'Hai', history: [{ role: 'system', content: 'Tes' }] },
    { message: 'Hai', history: [{ role: 'assistant', content: ' ' }] },
    { message: 'Hai', history: Array(11).fill({ role: 'user', content: 'A' }) },
    { message: 'Hai', role: 'ADMIN' },
  ])('rejects invalid chat input %#', async (body) => {
    await expect(validate(body)).rejects.toMatchObject({ status: 400 });
  });

  it('requires nonempty points', async () => {
    await expect(
      validate({ ...draft, points: ' ' }, GenerateDescriptionDto),
    ).rejects.toMatchObject({ status: 400 });
  });
});

describe('Salma AI', () => {
  it('uses the event schedule and remaining seats without ticket IDs', async () => {
    const { service, fetchMock, findMany } = setup();
    findMany.mockResolvedValueOnce([
      {
        ...draft,
        city: 'Bandung',
        description: 'Belajar React',
        date: new Date('2030-01-01T00:00:00Z'),
        startTime: new Date('1970-01-01T09:00:00Z'),
        capacity: 10,
        _count: { registrations: 2 },
      },
    ]);
    const ticket = 'c366114c-aadb-4c98-a767-09c777abc109';
    await expect(
      service.ask('a', { message: 'Sisa kursi? ' + ticket }),
    ).resolves.toEqual({ reply: 'Contoh jawaban.' });
    const sent = JSON.parse(fetchMock.mock.calls[0][1].body);
    const context = JSON.parse(sent.messages[1].content);
    expect(context.events[0]).toMatchObject({
      date: '2030-01-01',
      startTime: '09:00',
      remainingCapacity: 8,
    });
    expect(sent.messages[1].content).not.toContain(ticket);
  });

  it('protects the generator and returns 403 for USER', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, ChatController)).toContain(JwtGuard);
    const route = ChatController.prototype.generateDescription;
    expect(Reflect.getMetadata(GUARDS_METADATA, route)).toContain(AdminGuard);
    const context = {
      switchToHttp: () => ({ getRequest: () => ({ user: { role: 'USER' } }) }),
    } as unknown as ExecutionContext;
    expect(() => new AdminGuard().canActivate(context)).toThrow(
      expect.objectContaining({ status: 403 }),
    );
  });

  it('returns a draft without database access', async () => {
    const { service, findMany, fetchMock } = setup();
    await expect(service.generateDescription('admin', draft)).resolves.toEqual({
      description: 'Contoh jawaban.',
    });
    expect(findMany).not.toHaveBeenCalled();
    const sent = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(JSON.parse(sent.messages[1].content)).toEqual(draft);
  });

  it('limits repeated calls per account, not across accounts', async () => {
    const { service, fetchMock } = setup();
    await service.ask('a', { message: 'Halo' });
    await expect(service.ask('a', { message: 'Halo' })).rejects.toMatchObject({
      status: 429,
    });
    await service.ask('b', { message: 'Halo' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('limits repeated generation', async () => {
    const { service } = setup();
    await service.generateDescription('a', draft);
    await expect(service.generateDescription('a', draft)).rejects.toMatchObject({
      status: 429,
    });
  });

  it('returns 503 if Groq is unavailable', async () => {
    const { service, fetchMock } = setup();
    fetchMock.mockRejectedValueOnce(new Error('offline'));
    await expect(service.ask('a', { message: 'Halo' })).rejects.toMatchObject({
      status: 503,
    });
  });

  it('returns 503 for an empty draft', async () => {
    const { service, fetchMock } = setup();
    fetchMock.mockResolvedValueOnce(Response.json({ choices: [] }));
    await expect(service.generateDescription('a', draft)).rejects.toMatchObject({
      status: 503,
    });
  });
});
