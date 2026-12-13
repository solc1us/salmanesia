import 'dotenv/config';
import { defineConfig } from 'prisma/config';

const directUrl = process.env.DIRECT_URL?.trim();
const databaseUrl = process.env.DATABASE_URL?.trim();
const url = databaseUrl
  ? URL.parse(databaseUrl)
  : directUrl
    ? URL.parse(directUrl)
    : undefined;

if (
  databaseUrl &&
  (!url || !['postgres:', 'postgresql:'].includes(url.protocol))
) {
  throw new Error('DATABASE_URL must be a PostgreSQL connection URL');
}

url?.searchParams.set('schema', 'salmanesia');
url?.searchParams.set('sslmode', 'require');
url?.searchParams.set('sslaccept', 'accept_invalid_certs');

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  ...(url && { datasource: { url: url.href } }),
});
