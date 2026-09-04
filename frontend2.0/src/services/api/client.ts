// ============================================================
// RevivePay — Centralized Typed HTTP Client Abstraction
// ============================================================

import { apiConfig } from './config';
import { ApiError, ApiResponse, RequestConfig } from './types';

class ApiClient {
  /**
   * Dispatches an HTTP request with timeout and error handling
   */
  async request<T = any>(
    endpoint: string,
    config: RequestConfig = {},
  ): Promise<ApiResponse<T>> {
    const baseUrl = apiConfig.getBaseUrl();
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    let url = `${baseUrl}${cleanEndpoint}`;

    // Handle query parameters
    if (config.params) {
      const query = new URLSearchParams();
      Object.entries(config.params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          query.append(key, String(value));
        }
      });
      const queryString = query.toString();
      if (queryString) {
        url += (url.includes('?') ? '&' : '?') + queryString;
      }
    }

    const timeoutMs = config.timeoutMs || apiConfig.getDefaultTimeout();
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const headers = new Headers(config.headers || {});
    if (!headers.has('Content-Type') && config.body && typeof config.body === 'string') {
      headers.set('Content-Type', 'application/json');
    }
    if (!headers.has('Accept')) {
      headers.set('Accept', 'application/json');
    }

    try {
      const response = await fetch(url, {
        ...config,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      // Handle non-2xx status codes
      if (!response.ok) {
        let errorData: any = null;
        let errorMessage = `HTTP Error ${response.status}: ${response.statusText}`;

        try {
          errorData = await response.json();
          if (errorData?.message) {
            errorMessage = Array.isArray(errorData.message)
              ? errorData.message.join(', ')
              : errorData.message;
          }
        } catch {
          // If response body is not JSON, use default error message
        }

        throw new ApiError(response.status, response.statusText, errorMessage, errorData);
      }

      // Parse JSON response
      let data: T;
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        data = await response.json();
      } else {
        data = (await response.text()) as unknown as T;
      }

      return {
        data,
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
      };
    } catch (err: any) {
      clearTimeout(timeoutId);

      if (err.name === 'AbortError') {
        throw new ApiError(
          408,
          'Request Timeout',
          `Request to '${cleanEndpoint}' timed out after ${timeoutMs}ms`,
        );
      }

      if (err instanceof ApiError) {
        throw err;
      }

      throw new ApiError(
        0,
        'Network Error',
        err.message || 'Unable to connect to RevivePay Backend API',
      );
    }
  }

  get<T = any>(endpoint: string, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...config, method: 'GET' });
  }

  post<T = any>(endpoint: string, body?: any, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      ...config,
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  put<T = any>(endpoint: string, body?: any, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      ...config,
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  patch<T = any>(endpoint: string, body?: any, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      ...config,
      method: 'PATCH',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  delete<T = any>(endpoint: string, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...config, method: 'DELETE' });
  }
}

export const apiClient = new ApiClient();
