import 'dotenv/config';
import { defineConfig } from 'prisma/config';

const connectionUrl =
  process.env.DIRECT_URL?.trim() || process.env.DATABASE_URL?.trim();

const url = connectionUrl ? URL.parse(connectionUrl) : null;

url?.searchParams.set('schema', 'salmanesia');
url?.searchParams.set('sslmode', 'require');
url?.searchParams.set(
  'sslaccept',
  process.env.NODE_ENV === 'production' ? 'strict' : 'accept_invalid_certs',
);

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  ...(url && { datasource: { url: url.href } }),
});
