import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { DomainError } from '../errors';

/** Every error leaves the API as `{ code, message }` with a proper HTTP status. */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly log = new Logger('Error');

  catch(err: unknown, host: ArgumentsHost) {
    const reply = host.switchToHttp().getResponse<FastifyReply>();
    if (err instanceof DomainError) {
      return reply.status(err.status).send({ code: err.code, message: err.message });
    }
    if (err instanceof HttpException) {
      return reply.status(err.getStatus()).send({ code: 'HTTP_ERROR', message: err.message });
    }
    this.log.error(err instanceof Error ? err.stack : String(err));
    return reply.status(500).send({ code: 'INTERNAL', message: 'Something went wrong on our side. Please try again' });
  }
}
