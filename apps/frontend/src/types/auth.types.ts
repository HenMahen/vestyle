export type UserRole = 'CUSTOMER' | 'ADMIN';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phoneNumber?: string | null;
  role: UserRole;
  createdAt?: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface LoginResponseData {
  accessToken: string;
  user: AuthUser;
}

export interface RegisterResponseData {
  user: AuthUser;
}

export interface RefreshResponseData {
  accessToken: string;
}

export interface UpdateProfilePayload {
  name?: string;
  email?: string;
  phoneNumber?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface CustomerDirectoryItem {
  id: string;
  name: string;
  email: string;
  phoneNumber: string | null;
  ordersCount: number;
  createdAt: string;
}
