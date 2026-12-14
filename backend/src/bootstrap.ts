import {
  BadRequestException,
  StandardSchemaValidationPipe,
  type INestApplication,
} from '@nestjs/common';

const DEFAULT_CORS_ORIGINS = 'http://localhost:5173,http://127.0.0.1:5173';

export function parseCorsOrigins(
  rawOrigins = process.env.CORS_ORIGINS,
): string[] {
  const value = rawOrigins ?? DEFAULT_CORS_ORIGINS;
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new StandardSchemaValidationPipe({
      exceptionFactory: (issues) =>
        new BadRequestException({
          statusCode: 400,
          error: 'Bad Request',
          message: issues.map((issue) => issue.message),
        }),
    }),
  );

  const origins = parseCorsOrigins();
  if (origins.length > 0) {
    app.enableCors({
      origin: origins.includes('*') ? true : origins,
      credentials: true,
    });
  }
}
