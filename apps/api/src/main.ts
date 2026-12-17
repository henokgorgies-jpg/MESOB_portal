import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import compression = require('compression');
import cookieParser = require('cookie-parser');
import helmet from 'helmet';
import { AppModule } from './app.module';
import {
  createCorsOriginChecker,
  createTrustProxyMatcher,
  validateEnv,
} from './config/env.validation';

export async function createConfiguredApp(): Promise<NestExpressApplication> {
  const validatedConfig = validateEnv(process.env);
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.set('trust proxy', createTrustProxyMatcher(validatedConfig.trustedProxyIps));

  // Security & HTTP middleware
  app.use(helmet());
  app.use(compression());
  app.use(cookieParser());

  // CORS
  app.enableCors({
    origin: createCorsOriginChecker(validatedConfig.allowedOrigins),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token', 'X-Auth-Transport'],
    exposedHeaders: ['X-CSRF-Token'],
  });

  // Global prefix
  const prefix = process.env.API_PREFIX || 'api/v1';
  app.setGlobalPrefix(prefix);

  // Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Swagger (disabled in production)
  if (process.env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('Wolkite MESOB Portal API')
      .setDescription('REST API for Wolkite MESOB One-Stop Service Center')
      .setVersion('1.0')
      .addBearerAuth()
      .addTag('Authentication')
      .addTag('Institutions')
      .addTag('Services')
      .addTag('Applications')
      .addTag('Queue')
      .addTag('Complaints')
      .addTag('CMS')
      .addTag('Dashboard')
      .build();
    const document = SwaggerModule.createDocument(app as any, config);
    SwaggerModule.setup('api/docs', app as any, document);
  }

  return app;
}

async function bootstrap() {
  const app = await createConfiguredApp();
  const prefix = process.env.API_PREFIX || 'api/v1';
  const port = process.env.PORT || 4000;
  await app.listen(port);
  console.log(`MESOB API running on port ${port} (/${prefix})`);
}

if (require.main === module) {
  bootstrap();
}
