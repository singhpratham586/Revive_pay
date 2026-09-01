// ============================================================
// RevivePay — Frontend Auth API Service
// ============================================================

import { apiClient } from './client';
import { tokenStorage } from './token';

export interface UserDto {
  id: string;
  email: string;
  fullName: string;
  role: 'ADMIN' | 'OPERATOR' | 'AUDITOR' | 'VIEWER';
  organizationId: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface LoginResponseDto {
  accessToken: string;
  refreshToken: string;
  user: UserDto;
}

export interface RefreshTokenResponseDto {
  accessToken: string;
  refreshToken: string;
}

export interface LogoutResponseDto {
  success: boolean;
  message: string;
}

/**
 * Authenticates user and securely caches tokens in storage
 */
export async function login(dto: LoginDto): Promise<LoginResponseDto> {
  const res = await apiClient.post<LoginResponseDto>('/auth/login', dto);
  if (res.data.accessToken) {
    tokenStorage.setTokens(res.data.accessToken, res.data.refreshToken);
  }
  return res.data;
}

/**
 * Exchanges valid refresh token for rotated access & refresh tokens
 */
export async function refreshToken(token?: string): Promise<RefreshTokenResponseDto> {
  const refToken = token || tokenStorage.getRefreshToken();
  if (!refToken) {
    throw new Error('No refresh token available');
  }

  const res = await apiClient.post<RefreshTokenResponseDto>('/auth/refresh', {
    refreshToken: refToken,
  });

  if (res.data.accessToken) {
    tokenStorage.setTokens(res.data.accessToken, res.data.refreshToken);
  }

  return res.data;
}

/**
 * Revokes refresh session and clears cached client tokens
 */
export async function logout(): Promise<LogoutResponseDto> {
  const refToken = tokenStorage.getRefreshToken();
  let responseData: LogoutResponseDto = { success: true, message: 'Logged out' };

  if (refToken) {
    try {
      const res = await apiClient.post<LogoutResponseDto>('/auth/logout', {
        refreshToken: refToken,
      }, {
        headers: tokenStorage.getAuthHeaders(),
      });
      responseData = res.data;
    } catch {
      // Proceed with client cleanup even if network request fails
    }
  }

  tokenStorage.clearTokens();
  return responseData;
}

/**
 * Fetches authenticated user profile scoped to tenant
 */
export async function getCurrentUser(): Promise<UserDto> {
  const res = await apiClient.get<UserDto>('/users/me', {
    headers: tokenStorage.getAuthHeaders(),
  });
  return res.data;
}
