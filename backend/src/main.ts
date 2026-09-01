import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('RevivePayBootstrap');
  const app = await NestFactory.create(AppModule);

  // Security Headers
  app.use(helmet());

  // Global Prefix
  app.setGlobalPrefix('api/v1');

  // Request Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // CORS Configuration
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  app.enableCors({
    origin: [frontendUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
  });

  // Swagger / OpenAPI Documentation
  const config = new DocumentBuilder()
    .setTitle('RevivePay API')
    .setDescription(
      'AI Revenue Recovery Platform API — Deterministic Financial Safety & Autonomous Payment Recovery',
    )
    .setVersion('1.0.0')
    .addTag('System', 'Health & Infrastructure diagnostics')
    .addTag('Authentication', 'JWT login, session refresh, and logout')
    .addTag('Users & RBAC', 'Tenant-isolated user management & role access')
    .addTag('Payments', 'Subscription payment processing, failure categorization, and sandbox simulation')
    .addTag('Recovery Engine', 'State machine orchestration, lifecycle transitions, and attempt logs')
    .addTag('Policy Guard & Compliance', 'Deterministic safety evaluations, rule thresholds, and signed execution authorizations')
    .addTag('AI Decision Engine', 'Root-cause diagnosis, strategy recommendations, and deterministic offline fallback matrix')
    .addTag('Queues & Schedulers', 'Asynchronous recovery pipelines, delayed retry timers, and queue health telemetry')
    .addTag('Recovery Executor', 'Idempotent execution boundary, sandbox payment operations, and cryptographic token verification')
    .addTag('Webhooks Ingestion', 'HMAC-SHA256 signature verification, event deduplication, and inbound payment gateway triggers')
    .addTag('Audit Trail & Compliance Ledger', 'Append-only tamper-evident SHA-256 cryptographic audit chain and verification')
    .addTag('Analytics & Real-Time KPIs', 'Real-time financial analytics, multi-stage recovery funnel, and compliance metrics')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Enter your JWT access token',
        in: 'header',
      },
      'JWT-auth',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 4000;
  await app.listen(port);

  logger.log(`=======================================================`);
  logger.log(`🚀 RevivePay API running at: http://localhost:${port}/api/v1`);
  logger.log(`📚 Swagger Documentation at: http://localhost:${port}/api/docs`);
  logger.log(`🏥 Health Check Endpoint at: http://localhost:${port}/api/v1/health`);
  logger.log(`=======================================================`);
}

bootstrap();
