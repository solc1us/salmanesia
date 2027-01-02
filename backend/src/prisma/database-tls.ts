import { X509Certificate } from 'node:crypto';

export function databaseConnection(
  raw: string,
  caPem?: string,
  mode = 'verify-full',
  environment?: string,
) {
  const url = URL.parse(raw);
  if (
    !url ||
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !url.hostname
  ) {
    throw new Error('Expected a PostgreSQL connection URL with a host');
  }
  // pg parses URL options after PoolConfig. Never let them replace ssl or the host.
  for (const key of [...url.searchParams.keys()]) {
    if (/^(ssl|schema$|uselibpqcompat$|host$|hostaddr$|socket$)/i.test(key))
      url.searchParams.delete(key);
  }
  if (
    mode === 'disable' &&
    ['development', 'test'].includes(environment ?? '') &&
    ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  ) {
    return { url, ssl: false as const };
  }
  if (mode !== 'verify-full')
    throw new Error(
      'DATABASE_SSL_MODE must be verify-full (disable is only for local development/test)',
    );
  const ca = caPem?.trim().replace(/\\n/g, '\n');
  if (ca) {
    try {
      new X509Certificate(ca);
    } catch {
      throw new Error('DATABASE_CA_CERT must contain a PEM certificate');
    }
  }
  return { url, ssl: { rejectUnauthorized: true, ...(ca && { ca }) } };
}
