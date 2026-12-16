import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Request, Response } from 'express';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Internal server error';
    let errors: unknown = null;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
        const { stack } = exception;
        this.logger.error(`HTTP ${status} on ${request.method} ${request.url}`, stack);
        message = 'Internal server error';
      } else {
        const exceptionResponse = exception.getResponse();
        if (typeof exceptionResponse === 'string') {
          message = exceptionResponse;
        } else if (exceptionResponse && typeof exceptionResponse === 'object') {
          const res = exceptionResponse as Record<string, unknown>;
          if (typeof res.message === 'string' || Array.isArray(res.message)) {
            message = res.message as string | string[];
          }
          errors = res.errors ?? null;
        }
      }
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === 'P2025') {
        status = HttpStatus.NOT_FOUND;
        message = 'Resource not found';
      } else if (exception.code === 'P2002') {
        status = HttpStatus.CONFLICT;
        message = 'Resource already exists';
      } else if (exception.code === 'P2003') {
        status = HttpStatus.BAD_REQUEST;
        message = 'Invalid reference';
      } else {
        this.logger.error(
          `Prisma error ${exception.code} on ${request.method} ${request.url}`,
          exception.stack,
        );
      }
    } else if (exception instanceof Error) {
      const { stack } = exception;
      this.logger.error(`Unhandled error on ${request.method} ${request.url}`, stack);
    } else {
      this.logger.error(`Unhandled non-Error exception on ${request.method} ${request.url}`);
    }

    response.status(status).json({
      success: false,
      statusCode: status,
      message,
      errors,
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }
}
