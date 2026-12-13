import 'dotenv/config';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { abortOnError: false });
  const port = Number(app.get(ConfigService).get<string>('PORT') || 3000);

  app.setGlobalPrefix('api');
  app.enableCors({
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  });
  app.enableShutdownHooks();
  await app.listen(port);
}

void bootstrap().catch(() => {
  console.error('Backend startup failed. Check the environment configuration.');
  process.exitCode = 1;
});
