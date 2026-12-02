export type PlatformRoleCode =
  | 'SUPER_ADMIN'
  | 'PLATFORM_ADMIN'
  | 'PLATFORM_SUPPORT'
  | 'PLATFORM_FINANCE'
  | 'PLATFORM_ANALYST';

export type PermissionCode = 'VIEW' | 'CREATE' | 'UPDATE' | 'DELETE' | 'EXPORT' | 'MANAGE';

export interface PlatformUserProfile {
  id: number;
  username: string;
  email: string;
  fullName: string;
  phone?: string | null;
  role: PlatformRoleCode | string;
  userScope: string;
  active: boolean;
  twoFactorEnabled: boolean;
  mustChangePassword: boolean;
  lastLoginAt?: string | null;
  permissions: PermissionCode[];
}

export interface SuperAdminAuthResponse {
  token: string;
  refreshToken: string;
  tokenType: string;
  expiresInMs: number;
  requiresTwoFactor: boolean;
  user?: PlatformUserProfile;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface PlatformApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp?: string;
}
