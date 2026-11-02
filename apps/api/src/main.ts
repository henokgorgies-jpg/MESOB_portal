import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import * as compression from 'compression';
import helmet from 'helmet';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Security
  app.use(helmet());
  app.use(compression());

  // CORS
  app.enableCors({
    origin: process.env.APP_URL || 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // Global prefix
  const prefix = process.env.API_PREFIX || 'api/v1';
  app.setGlobalPrefix(prefix);

  // Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );

  // Swagger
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

  const port = process.env.PORT || 4000;
  await app.listen(port);
  console.log(`🚀 MESOB API running at http://localhost:${port}/${prefix}`);
  console.log(`📚 API Docs at http://localhost:${port}/api/docs`);
}

bootstrap();
