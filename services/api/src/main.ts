import 'reflect-metadata';
import { env } from './config/env';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter({ trustProxy: true }), {
    logger: ['log', 'warn', 'error'],
    bodyParser: false, // we register our own JSON parser below
  });

  // JSON parser that (a) accepts an empty body for action-style POSTs and (b) keeps the raw text,
  // which is needed to verify Razorpay webhook signatures.
  const fastify = app.getHttpAdapter().getInstance();
  fastify.removeContentTypeParser('application/json');
  fastify.addContentTypeParser('application/json', { parseAs: 'string' }, (req, body, done) => {
    (req as unknown as { rawBody: Buffer }).rawBody = Buffer.from(body as string);
    try {
      done(null, body ? JSON.parse(body as string) : {});
    } catch {
      done(Object.assign(new Error('Invalid JSON body'), { statusCode: 400 }), undefined);
    }
  });
  app.setGlobalPrefix('v1');
  app.useGlobalFilters(new HttpExceptionFilter());
  app.enableCors({
    origin: env.corsOrigins,
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Device-Key', 'X-Admission-Token'],
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  });
  app.getHttpAdapter().get('/health', (_req, reply) => {
    reply.send({ ok: true });
  });
  await app.listen(env.port, '0.0.0.0');
  new Logger('FairSeat').log(`API ready on http://localhost:${env.port}/v1`);
}
void bootstrap();
