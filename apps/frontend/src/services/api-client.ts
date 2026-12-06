import type {
  ApiErrorResponse,
  ApiSuccessResponse,
  FieldError,
} from '@/types/api.types';
import type { RefreshResponseData } from '@/types/auth.types';

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1'
).replace(/\/$/, '');

// Keep access token strictly in memory (never in localStorage).
let accessTokenInMemory: string | null = null;
let inFlightRefresh: Promise<string | null> | null = null;
let onUnauthorizedCallback: (() => void) | null = null;

export function setAccessToken(token: string | null): void {
  accessTokenInMemory = token;
}

export function getAccessToken(): string | null {
  return accessTokenInMemory;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorizedCallback = handler;
}

export class ApiClientError extends Error {
  readonly statusCode: number;
  readonly errors?: FieldError[];
  readonly data?: unknown;

  constructor(
    message: string,
    statusCode: number,
    errors?: FieldError[],
    data?: unknown,
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = statusCode;
    this.errors = errors;
    this.data = data;
  }
}

export interface ApiRequestOptions extends RequestInit {
  skipAuthRefresh?: boolean;
}

async function performTokenRefresh(): Promise<string | null> {
  if (!inFlightRefresh) {
    inFlightRefresh = (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
        });
        const body = (await res.json().catch(() => null)) as
          | ApiSuccessResponse<RefreshResponseData>
          | ApiErrorResponse
          | null;

        if (!res.ok || !body || !body.success || !body.data?.accessToken) {
          accessTokenInMemory = null;
          return null;
        }

        accessTokenInMemory = body.data.accessToken;
        return accessTokenInMemory;
      } catch {
        accessTokenInMemory = null;
        return null;
      } finally {
        inFlightRefresh = null;
      }
    })();
  }

  return inFlightRefresh;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<ApiSuccessResponse<T>> {
  const { skipAuthRefresh = false, ...fetchOptions } = options;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  const execute = async (): Promise<Response> => {
    const headers = new Headers(fetchOptions.headers);

    if (!(fetchOptions.body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    if (accessTokenInMemory && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${accessTokenInMemory}`);
    }

    try {
      return await fetch(`${API_BASE_URL}${normalizedPath}`, {
        ...fetchOptions,
        headers,
        credentials: 'include',
      });
    } catch {
      throw new ApiClientError(
        'Unable to reach the VESTYLE backend API. Check that the backend server is running.',
        0,
      );
    }
  };

  let response = await execute();

  const shouldAttemptRefresh =
    response.status === 401 &&
    !skipAuthRefresh &&
    !normalizedPath.startsWith('/auth/login') &&
    !normalizedPath.startsWith('/auth/register') &&
    !normalizedPath.startsWith('/auth/refresh');

  if (shouldAttemptRefresh) {
    const refreshedToken = await performTokenRefresh();
    if (refreshedToken) {
      response = await execute();
    } else if (onUnauthorizedCallback) {
      onUnauthorizedCallback();
    }
  }

  const body = (await response.json().catch(() => null)) as
    | ApiSuccessResponse<T>
    | ApiErrorResponse
    | null;

  if (!response.ok || !body || !body.success) {
    const errorBody = body as ApiErrorResponse | null;
    throw new ApiClientError(
      errorBody?.message || `Request failed with status ${response.status}`,
      errorBody?.statusCode || response.status,
      errorBody?.errors,
      errorBody?.data,
    );
  }

  return body;
}

export function getApiBaseUrl(): string {
  return API_BASE_URL;
}
