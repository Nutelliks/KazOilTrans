import { API_BASE_URL } from '@/lib/env';
import { tokenStorage } from '@/lib/auth-storage';
import type { ApiErrorDetail } from '@/types';

export class ApiError extends Error {
  readonly status: number;

  readonly details: ApiErrorDetail[];

  constructor(status: number, detail: string, details: ApiErrorDetail[] = []) {
    super(detail);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

/** Emitted when the backend rejects the stored token. */
export const UNAUTHORIZED_EVENT = 'kazoiltrans:unauthorized';

export type QueryValue = string | number | boolean | undefined | null;

export function buildQuery(params?: Record<string, QueryValue>): string {
  if (!params) return '';
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    search.append(key, String(value));
  });
  const query = search.toString();
  return query ? `?${query}` : '';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function extractError(status: number, payload: unknown): ApiError {
  if (typeof payload === 'string' && payload.trim()) {
    return new ApiError(status, payload);
  }
  if (isRecord(payload)) {
    const detail = payload.detail;
    if (typeof detail === 'string') {
      return new ApiError(status, detail);
    }
    if (Array.isArray(detail)) {
      const details = detail.filter(isRecord).map((entry) => ({
        loc: Array.isArray(entry.loc) ? (entry.loc as (string | number)[]) : [],
        msg: typeof entry.msg === 'string' ? entry.msg : String(entry.msg ?? ''),
        type: typeof entry.type === 'string' ? entry.type : 'value_error',
      }));
      const summary = details.map((entry) => entry.msg).filter(Boolean).join('; ');
      return new ApiError(status, summary || 'Validation error', details);
    }
  }
  return new ApiError(status, status === 401 ? 'Not authenticated' : 'Request failed');
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  params?: Record<string, QueryValue>;
  signal?: AbortSignal;
  headers?: Record<string, string>;
  raw?: boolean;
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, params, signal, headers = {}, raw = false } = options;
  const url = `${API_BASE_URL}${path}${buildQuery(params)}`;

  const requestHeaders: Record<string, string> = { Accept: 'application/json', ...headers };
  if (body !== undefined && !raw) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  const token = tokenStorage.getAccessToken();
  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: body === undefined ? undefined : raw ? (body as BodyInit) : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }
    throw new ApiError(0, 'network_error');
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');
  const payload: unknown = isJson ? await response.json().catch(() => null) : await response.text();

  if (!response.ok) {
    if (response.status === 401) {
      tokenStorage.clear();
      window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
    }
    throw extractError(response.status, payload);
  }

  return payload as T;
}

export const http = {
  get: <T>(path: string, params?: Record<string, QueryValue>, signal?: AbortSignal): Promise<T> =>
    request<T>(path, { method: 'GET', params, signal }),
  post: <T>(path: string, body?: unknown, params?: Record<string, QueryValue>): Promise<T> =>
    request<T>(path, { method: 'POST', body, params }),
  patch: <T>(path: string, body?: unknown): Promise<T> => request<T>(path, { method: 'PATCH', body }),
  put: <T>(path: string, body?: unknown): Promise<T> => request<T>(path, { method: 'PUT', body }),
  delete: <T>(path: string): Promise<T> => request<T>(path, { method: 'DELETE' }),
  upload: async <T>(path: string, file: File): Promise<T> => {
    const form = new FormData();
    form.append('file', file);
    return request<T>(path, { method: 'POST', body: form, raw: true });
  },
};
