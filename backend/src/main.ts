import 'dotenv/config';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureHttp } from './http.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { abortOnError: false });
  const port = Number(app.get(ConfigService).get<string>('PORT') || 3000);

  configureHttp(app);
  app.enableShutdownHooks();
  await app.listen(port);
}

void bootstrap().catch(() => {
  console.error('Backend startup failed. Check the environment configuration.');
  process.exitCode = 1;
});
