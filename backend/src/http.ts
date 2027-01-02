import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { RequestHandler } from 'express';
import { createRequire } from 'node:module';

// Literal paths let serverless file tracing include the files Nest normally
// discovers only by looking up the distribution directory at runtime.
const require = createRequire(import.meta.url);
const swaggerAssets = new Map([
  ['/swagger-ui.css', require.resolve('swagger-ui-dist/swagger-ui.css')],
  [
    '/swagger-ui-bundle.js',
    require.resolve('swagger-ui-dist/swagger-ui-bundle.js'),
  ],
  [
    '/swagger-ui-standalone-preset.js',
    require.resolve('swagger-ui-dist/swagger-ui-standalone-preset.js'),
  ],
  ['/favicon-16x16.png', require.resolve('swagger-ui-dist/favicon-16x16.png')],
  ['/favicon-32x32.png', require.resolve('swagger-ui-dist/favicon-32x32.png')],
]);
const serveSwaggerAsset: RequestHandler = (req, res, next) => {
  const file = swaggerAssets.get(req.path);
  if (!file || !['GET', 'HEAD'].includes(req.method)) return next();
  res.sendFile(file);
};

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
  app.use('/api/docs', serveSwaggerAsset);
  SwaggerModule.setup('api/docs', app, () =>
    SwaggerModule.createDocument(app, spec),
  );
}
