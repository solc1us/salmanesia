import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function configureHttp(app: INestApplication) {
  const origins = process.env.CORS_ORIGINS?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  const production = process.env.NODE_ENV === 'production';
  if (production && !origins?.length) {
    throw new Error('CORS_ORIGINS is required in production');
  }

  app.setGlobalPrefix('api');
  app.enableCors({
    origin: origins?.length
      ? origins
      : ['http://localhost:5173', 'http://127.0.0.1:5173'],
  });
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      validationError: { target: false, value: false },
    }),
  );

  const spec = new DocumentBuilder()
    .setTitle('Salmanesia API')
    .setDescription(
      'Masukkan accessToken melalui Authorize. Gunakan data uji untuk operasi tulis.',
    )
    .setVersion('2.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, () =>
    SwaggerModule.createDocument(app, spec),
  );
}
