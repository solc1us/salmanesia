import 'dotenv/config';
import { defineConfig } from 'prisma/config';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { databaseConnection } from './src/prisma/database-tls.js';

const connectionUrl =
  process.env.DIRECT_URL?.trim() || process.env.DATABASE_URL?.trim();

function cliUrl(raw: string) {
  const { url, ssl } = databaseConnection(
    raw,
    process.env.DATABASE_CA_CERT,
    process.env.DATABASE_SSL_MODE,
    process.env.NODE_ENV,
  );
  url.searchParams.set('schema', 'salmanesia');
  url.searchParams.set('sslmode', ssl ? 'require' : 'disable');
  if (ssl) {
    url.searchParams.set('sslaccept', 'strict');
    if (ssl.ca) {
      // The Prisma schema engine takes a CA filename, not inline PEM.
      const dir = mkdtempSync(join(tmpdir(), 'salmanesia-ca-'));
      process.once('exit', () => rmSync(dir, { recursive: true, force: true }));
      const path = join(dir, 'ca.pem');
      writeFileSync(path, ssl.ca, { mode: 0o600 });
      url.searchParams.set('sslcert', path);
    }
  }
  return url.href;
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  ...(connectionUrl && { datasource: { url: cliUrl(connectionUrl) } }),
});
