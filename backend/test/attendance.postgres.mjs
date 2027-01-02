// Run after npm run build: node --test test/attendance.postgres.mjs
// Uses only a new loopback cluster. Never consume a developer's database URL.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { NestFactory } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { configureHttp } from '../dist/http.js';
import { PrismaService } from '../dist/prisma/prisma.service.js';

test('attendance via Nest HTTP and disposable PostgreSQL', async (t) => {
  const host = '127.0.0.1';
  const socket = createServer();
  await new Promise((resolve) => socket.listen(0, host, resolve));
  const { port } = socket.address();
  await new Promise((resolve) => socket.close(resolve));
  const dir = mkdtempSync(join(tmpdir(), 'salmanesia-test-'));
  const cluster = join(dir, 'pg');
  const password = randomBytes(24).toString('hex');
  const passwordFile = join(dir, 'password');
  const ctl = (...args) =>
    execFileSync('pg_ctl', ['-D', cluster, '-w', ...args], {
      stdio: 'inherit',
    });
  let started = false;
  let app;
  t.after(async () => {
    try {
      await app?.close();
    } finally {
      if (started) ctl('-m', 'fast', 'stop');
      rmSync(dir, { recursive: true, force: true });
    }
  });
  writeFileSync(passwordFile, password, { mode: 0o600 });
  execFileSync('initdb', [
    '-D',
    cluster,
    '-U',
    'fixture',
    '-A',
    'scram-sha-256',
    '--pwfile',
    passwordFile,
    '--no-locale',
    '-E',
    'UTF8',
  ]);
  ctl('-l', join(dir, 'postgres.log'), '-o', `-h ${host} -p ${port}`, 'start');
  started = true;
  execFileSync(
    'psql',
    [
      '-X',
      '-h',
      host,
      '-p',
      String(port),
      '-d',
      'postgres',
      '-U',
      'fixture',
      '-v',
      'ON_ERROR_STOP=1',
      '-f',
      'prisma/migrations/20261213000000_foundation/migration.sql',
    ],
    { env: { ...process.env, PGPASSWORD: password, PGHOSTADDR: host } },
  );
  Object.assign(process.env, {
    NODE_ENV: 'test',
    DATABASE_URL: `postgresql://fixture:${password}@${host}:${port}/postgres`,
    DATABASE_SSL_MODE: 'disable',
    DATABASE_CA_CERT: '',
    JWT_SECRET: randomBytes(32).toString('hex'),
    GROQ_API_KEY: '',
    GROQ_MODEL: '',
  });
  const { AppModule } = await import('../dist/app.module.js');
  app = await NestFactory.create(AppModule, {
    logger: false,
    abortOnError: false,
  });
  configureHttp(app);
  await app.listen(0, host);
  const api = `${await app.getUrl()}/api`;
  const db = app.get(PrismaService);
  const jwt = new JwtService({ secret: process.env.JWT_SECRET });
  async function account(role) {
    const id = randomUUID();
    await db.user.create({
      data: {
        id,
        name: role,
        username: role,
        email: `${role}@example.org`,
        passwordHash: 'unused',
        role,
      },
    });
    return jwt.sign({ sub: id, role }, { expiresIn: '5m' });
  }
  const admin = await account('ADMIN');
  const user = await account('USER');
  async function request(token, method, path, body) {
    const response = await fetch(api + path, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    return {
      status: response.status,
      data: response.status === 204 ? null : await response.json(),
    };
  }
  const event = async (title) => {
    const result = await request(admin, 'POST', '/events', {
      title,
      category: 'Seminar',
      description: 'Fixture',
      location: 'Aula',
      city: 'Bandung',
      date: '2099-01-01',
      startTime: '09:00',
      capacity: 2,
    });
    assert.equal(result.status, 201);
    return result.data.id;
  };
  const id = await event('Attendance');
  const other = await event('Other');
  const register = async (eventId = id) => {
    const result = await request(user, 'POST', `/events/${eventId}/register`);
    assert.equal(result.status, 201);
    return result.data;
  };
  const check = (ticket, token = admin, eventId = id) =>
    request(token, 'POST', `/events/${eventId}/check-in`, {
      ticketId: ticket.ticketId,
    });
  const cancel = (ticket) =>
    request(user, 'DELETE', `/me/registrations/${ticket.id}`);
  const participants = `/events/${id}/participants`;
  async function stats(registered, checked) {
    const { status, data } = await request(admin, 'GET', '/admin/stats');
    assert.equal(status, 200);
    assert.deepEqual(
      [data.totalEvents, data.totalRegistrations, data.totalCheckedIn],
      [2, registered, checked],
    );
    for (const eventId of [id, other])
      assert.deepEqual(
        data.perEvent.find((row) => row.eventId === eventId),
        {
          eventId,
          registeredCount: eventId === id ? registered : 0,
          checkedInCount: eventId === id ? checked : 0,
        },
      );
  }
  await stats(0, 0);
  const first = await register();
  await t.test(
    'USER cannot view attendance or check in even with a valid ticket',
    async () => {
      for (const path of [participants, '/admin/stats'])
        assert.equal((await request(user, 'GET', path)).status, 403);
      assert.equal((await check(first, user)).status, 403);
      await stats(1, 0);
    },
  );
  await t.test('cancelled ticket disappears and cannot check in', async () => {
    assert.equal((await cancel(first)).status, 204);
    assert.equal((await check(first)).status, 404);
    assert.deepEqual((await request(admin, 'GET', participants)).data, []);
    await stats(0, 0);
  });
  await t.test('cancellation and check-in cannot both win', async () => {
    const ticket = await register();
    const [cancelled, checked] = await Promise.all([
      cancel(ticket),
      check(ticket),
    ]);
    if (cancelled.status === 204) {
      assert.equal(checked.status, 404);
      await stats(0, 0);
    } else {
      assert.deepEqual([cancelled.status, checked.status], [409, 200]);
      await stats(1, 1);
    }
  });
  await t.test(
    'two scans record one attendance visible to participant and admin',
    async () => {
      const tickets = await request(user, 'GET', '/me/tickets');
      const eventId = other;
      const ticket = await register(eventId);
      assert.equal((await check(ticket)).status, 404);
      const scans = await Promise.all([
        check(ticket, admin, eventId),
        check(ticket, admin, eventId),
      ]);
      assert.deepEqual(scans.map((s) => s.status).sort(), [200, 409]);
      const winner = scans.find((s) => s.status === 200).data;
      assert.ok(winner.checkedInAt);
      assert.equal((await check(ticket, admin, eventId)).status, 409);
      assert.equal((await cancel(ticket)).status, 409);
      for (const [token, path] of [
        [user, '/me/tickets'],
        [admin, `/events/${eventId}/participants`],
      ]) {
        const { data } = await request(token, 'GET', path);
        assert.equal(
          data.find((row) => row.ticketId === ticket.ticketId).checkedInAt,
          winner.checkedInAt,
        );
      }
      const { data } = await request(admin, 'GET', '/admin/stats');
      assert.equal(data.totalCheckedIn, tickets.data.length + 1);
      assert.equal(data.totalRegistrations, data.totalCheckedIn);
      assert.equal(
        data.perEvent.find((row) => row.eventId === eventId).checkedInCount,
        1,
      );
    },
  );
});
