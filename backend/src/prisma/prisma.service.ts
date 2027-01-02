import { PrismaPg } from '@prisma/adapter-pg';
import {
  Injectable,
  OnApplicationShutdown,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { databaseConnection } from './database-tls.js';
import { PrismaClient } from '../generated/prisma/client.js';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnApplicationShutdown
{
  constructor(config: ConfigService) {
    const { url, ssl } = databaseConnection(
      config.get<string>('DATABASE_URL') ?? '',
      config.get<string>('DATABASE_CA_CERT'),
      config.get<string>('DATABASE_SSL_MODE'),
      config.get<string>('NODE_ENV'),
    );

    super({
      adapter: new PrismaPg(
        {
          connectionString: url.href,
          ssl,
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
