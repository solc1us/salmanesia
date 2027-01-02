import { rootCertificates } from 'node:tls';
import { describe, expect, it } from 'vitest';
import { databaseConnection } from '../src/prisma/database-tls.js';

const remote = 'postgresql://user@example.org/postgres';
const local = 'postgresql://127.0.0.1/postgres';

describe('database TLS policy', () => {
  it('verifies by default and prevents URL parameters overriding pg TLS', () => {
    const { url, ssl } = databaseConnection(
      `${remote}?sslmode=no-verify&ssl=false&sslaccept=accept_invalid_certs&sslcert=file&sslrootcert=file&schema=public&application_name=api`,
    );
    expect(ssl).toEqual({ rejectUnauthorized: true });
    expect(url.search).toBe('?application_name=api');
    expect(url.hostname).toBe('example.org');
  });
  it('supports actual and escaped newlines in a trusted PEM', () => {
    const ca = rootCertificates[0].trim();
    for (const pem of [ca, ca.replaceAll('\n', '\\n')]) {
      expect(
        databaseConnection(remote, pem, undefined, 'production').ssl,
      ).toEqual({ rejectUnauthorized: true, ca });
    }
  });
  it('fails closed on malformed certificates', () => {
    expect(() => databaseConnection(remote, 'not a certificate')).toThrow(
      'DATABASE_CA_CERT',
    );
  });
  it('allows explicit plaintext only for local development and test', () => {
    for (const environment of ['development', 'test']) {
      expect(
        databaseConnection(local, undefined, 'disable', environment).ssl,
      ).toBe(false);
      expect(() =>
        databaseConnection(remote, undefined, 'disable', environment),
      ).toThrow('DATABASE_SSL_MODE');
    }
    expect(() =>
      databaseConnection(local, undefined, 'disable', 'production'),
    ).toThrow('DATABASE_SSL_MODE');
    expect(() => databaseConnection(local, undefined, 'disable')).toThrow(
      'DATABASE_SSL_MODE',
    );
    expect(() =>
      databaseConnection(remote, undefined, 'no-verify', 'production'),
    ).toThrow('DATABASE_SSL_MODE');
  });
});
