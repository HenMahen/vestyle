import { apiRequest } from './api-client';
import type { ApiSuccessResponse } from '@/types/api.types';
import type {
  AuthUser,
  ChangePasswordPayload,
  CustomerDirectoryItem,
  LoginPayload,
  LoginResponseData,
  RefreshResponseData,
  RegisterPayload,
  RegisterResponseData,
  UpdateProfilePayload,
} from '@/types/auth.types';

export async function registerUser(
  payload: RegisterPayload,
): Promise<RegisterResponseData> {
  const response = await apiRequest<RegisterResponseData>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipAuthRefresh: true,
  });
  return response.data;
}

export async function loginUser(
  payload: LoginPayload,
): Promise<LoginResponseData> {
  const response = await apiRequest<LoginResponseData>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipAuthRefresh: true,
  });
  return response.data;
}

export async function loginAdmin(
  payload: LoginPayload,
): Promise<LoginResponseData> {
  const response = await apiRequest<LoginResponseData>('/auth/admin/login', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipAuthRefresh: true,
  });
  return response.data;
}

export async function refreshAccessToken(): Promise<RefreshResponseData> {
  const response = await apiRequest<RefreshResponseData>('/auth/refresh', {
    method: 'POST',
    skipAuthRefresh: true,
  });
  return response.data;
}

export async function logoutUser(): Promise<void> {
  await apiRequest<null>('/auth/logout', {
    method: 'POST',
    skipAuthRefresh: true,
  });
}

export async function fetchCurrentUser(): Promise<AuthUser> {
  const response = await apiRequest<AuthUser>('/auth/me', {
    method: 'GET',
  });
  return response.data;
}

export async function requestPasswordReset(email: string): Promise<string> {
  const response = await apiRequest<null>('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
    skipAuthRefresh: true,
  });
  return response.message;
}

export async function resetPassword(
  token: string,
  newPassword: string,
): Promise<string> {
  const response = await apiRequest<null>('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ token, newPassword }),
    skipAuthRefresh: true,
  });
  return response.message;
}

export async function updateMyProfile(
  payload: UpdateProfilePayload,
): Promise<AuthUser> {
  const response = await apiRequest<AuthUser>('/users/me', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return response.data;
}

export async function changeMyPassword(
  payload: ChangePasswordPayload,
): Promise<string> {
  const response = await apiRequest<null>('/users/me/password', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return response.message;
}

export async function fetchAdminCustomers(): Promise<
  ApiSuccessResponse<CustomerDirectoryItem[]>
> {
  return apiRequest<CustomerDirectoryItem[]>('/admin/customers?page=1&limit=12', {
    method: 'GET',
  });
}
