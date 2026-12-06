import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { RESPONSE_MESSAGE_KEY } from '../decorators/response-message.decorator';

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

export interface StandardSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

interface PaginatedPayload<T> {
  data: T;
  meta: PaginationMeta;
  message?: string;
}

function isPaginatedPayload(value: unknown): value is PaginatedPayload<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'data' in value &&
    'meta' in value &&
    typeof (value as Record<string, unknown>).meta === 'object'
  );
}

@Injectable()
export class TransformResponseInterceptor<T>
  implements NestInterceptor<T, StandardSuccessResponse<T>>
{
  constructor(private readonly reflector: Reflector) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<StandardSuccessResponse<T>> {
    const defaultMessage =
      this.reflector.getAllAndOverride<string>(RESPONSE_MESSAGE_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? 'Request successful';

    return next.handle().pipe(
      map((payload) => {
        if (isPaginatedPayload(payload)) {
          return {
            success: true as const,
            message: payload.message ?? defaultMessage,
            data: payload.data as T,
            meta: payload.meta,
          };
        }

        return {
          success: true as const,
          message: defaultMessage,
          data: (payload === undefined ? null : payload) as T,
        };
      }),
    );
  }
}
