// ============================================================
// RevivePay — In-Memory / Session Token Storage Manager
// ============================================================

let memoryAccessToken: string | null = null;
let memoryRefreshToken: string | null = null;

export const tokenStorage = {
  getAccessToken(): string | null {
    if (memoryAccessToken) return memoryAccessToken;
    try {
      return sessionStorage.getItem('revivepay_access_token');
    } catch {
      return null;
    }
  },

  getRefreshToken(): string | null {
    if (memoryRefreshToken) return memoryRefreshToken;
    try {
      return sessionStorage.getItem('revivepay_refresh_token');
    } catch {
      return null;
    }
  },

  setTokens(accessToken: string, refreshToken?: string): void {
    memoryAccessToken = accessToken;
    try {
      sessionStorage.setItem('revivepay_access_token', accessToken);
      if (refreshToken) {
        memoryRefreshToken = refreshToken;
        sessionStorage.setItem('revivepay_refresh_token', refreshToken);
      }
    } catch {
      // In-memory fallback if sessionStorage unavailable
    }
  },

  clearTokens(): void {
    memoryAccessToken = null;
    memoryRefreshToken = null;
    try {
      sessionStorage.removeItem('revivepay_access_token');
      sessionStorage.removeItem('revivepay_refresh_token');
    } catch {
      // Ignore storage cleanup error
    }
  },

  getAuthHeaders(): HeadersInit {
    const token = this.getAccessToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  },
};
