import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

export interface FieldError {
  field: string;
  message: string;
}

interface StandardErrorResponse {
  success: false;
  message: string;
  statusCode: number;
  errors?: FieldError[];
  data?: unknown;
}

@Catch()
export class GlobalHttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalHttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let errors: FieldError[] | undefined;
    let data: unknown;

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (
        typeof exceptionResponse === 'object' &&
        exceptionResponse !== null
      ) {
        const body = exceptionResponse as Record<string, unknown>;

        if (Array.isArray(body.errors)) {
          errors = body.errors as FieldError[];
        }

        if (typeof body.message === 'string') {
          message = body.message;
        } else if (Array.isArray(body.message)) {
          message = 'Validation failed';
          errors = body.message.map((item) => {
            if (typeof item === 'string') {
              const firstWord = item.split(' ')[0] || 'request';
              return { field: firstWord, message: item };
            }
            return { field: 'request', message: String(item) };
          });
        }

        if (body.data !== undefined) {
          data = body.data;
        }
      }
    } else {
      const errorStack =
        exception instanceof Error ? exception.stack : String(exception);
      this.logger.error(
        `Unhandled error on ${request.method} ${request.url}`,
        errorStack,
      );
      if (process.env.NODE_ENV !== 'production' && exception instanceof Error) {
        message = `Internal server error: ${exception.message}`;
      }
    }

    const payload: StandardErrorResponse = {
      success: false,
      message,
      statusCode,
    };

    if (errors && errors.length > 0) {
      payload.errors = errors;
    }

    if (data !== undefined) {
      payload.data = data;
    }

    response.status(statusCode).json(payload);
  }
}
