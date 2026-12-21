import { PrismaPg } from '@prisma/adapter-pg';
import {
  Injectable,
  OnApplicationShutdown,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaClient } from '../generated/prisma/client.js';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnApplicationShutdown
{
  constructor(config: ConfigService) {
    const url = URL.parse(config.get<string>('DATABASE_URL') ?? '');

    if (!url || !['postgres:', 'postgresql:'].includes(url.protocol)) {
      throw new Error('DATABASE_URL must be a PostgreSQL connection URL');
    }

    url.searchParams.delete('schema');
    url.searchParams.set(
      'sslmode',
      config.get<string>('NODE_ENV') === 'production'
        ? 'verify-full'
        : 'no-verify',
    );

    super({
      adapter: new PrismaPg(
        {
          connectionString: url.href,
          max: 2,
          connectionTimeoutMillis: 5_000,
        },
        { schema: 'salmanesia' },
      ),
      errorFormat: 'minimal',
    });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onApplicationShutdown() {
    await this.$disconnect();
  }
}
