import axios, { AxiosRequestConfig } from 'axios';

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const COOKIE_TRANSPORT_PATHS = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/mfa/verify'];
const CSRF_COOKIE_NAME = 'mesob_csrf_token';

/**
 * Resolves the configured API base URL, stripping trailing slashes and
 * falling back to `/api/v1` for same-origin local development.
 */
export function resolveApiBaseUrl(rawUrl: string | undefined = process.env.NEXT_PUBLIC_API_URL): string {
  const trimmed = (rawUrl || '').trim().replace(/\/+$/, '');
  return trimmed || '/api/v1';
}

export const API_BASE_URL = resolveApiBaseUrl();

let inMemoryCsrfToken: string | null = null;
let csrfBootstrapPromise: Promise<string | null> | null = null;

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') {
    return null;
  }
  const prefix = `${name}=`;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return null;
}

function isCookieTransportEndpoint(url?: string): boolean {
  if (!url) return false;
  const pathOnly = url.split('?')[0];
  return COOKIE_TRANSPORT_PATHS.some((endpoint) => pathOnly === endpoint || pathOnly.endsWith(endpoint));
}

function isAuthLifecycleBypassEndpoint(url?: string): boolean {
  if (!url) return false;
  const pathOnly = url.split('?')[0];
  return (
    pathOnly.endsWith('/auth/login') ||
    pathOnly.endsWith('/auth/register') ||
    pathOnly.endsWith('/auth/refresh') ||
    pathOnly.endsWith('/auth/mfa/verify')
  );
}

function isAuthMeEndpoint(url?: string): boolean {
  if (!url) return false;
  const pathOnly = url.split('?')[0];
  return pathOnly.endsWith('/auth/me');
}

function redirectToLoginOnExpiredSession(): void {
  if (typeof window === 'undefined') return;
  const path = window.location.pathname;
  if (path === '/citizen/login' || path === '/citizen/register' || path === '/staff/login') {
    return;
  }
  if (path.startsWith('/admin') || (path.startsWith('/reception') && !path.startsWith('/reception/display'))) {
    window.location.assign(new URL('/staff/login', window.location.origin).toString());
    return;
  }
  if (path.startsWith('/citizen')) {
    window.location.assign(new URL('/citizen/login', window.location.origin).toString());
  }
}

async function ensureCsrfToken(): Promise<string | null> {
  if (inMemoryCsrfToken) {
    return inMemoryCsrfToken;
  }
  const cookieToken = readCookie(CSRF_COOKIE_NAME);
  if (cookieToken) {
    inMemoryCsrfToken = cookieToken;
    return cookieToken;
  }
  if (typeof window === 'undefined') {
    return null;
  }
  if (!csrfBootstrapPromise) {
    csrfBootstrapPromise = axios
      .get(`${API_BASE_URL}/auth/csrf`, {
        withCredentials: true,
        timeout: 30000,
      })
      .then((res) => {
        const headerToken = res.headers?.['x-csrf-token'];
        const bodyToken = res.data?.data?.csrfToken ?? res.data?.csrfToken;
        const token = typeof headerToken === 'string' && headerToken
          ? headerToken
          : typeof bodyToken === 'string' && bodyToken
            ? bodyToken
            : null;
        if (token) {
          inMemoryCsrfToken = token;
        }
        return token;
      })
      .catch(() => null)
      .finally(() => {
        csrfBootstrapPromise = null;
      });
  }
  return csrfBootstrapPromise;
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
  timeout: 30000,
});

// Request interceptor — enforce cookie transport and CSRF double-submit header
api.interceptors.request.use(async (config) => {
  if (typeof FormData !== 'undefined' && config.data instanceof FormData && config.headers) {
    delete config.headers['Content-Type'];
  }

  if (isCookieTransportEndpoint(config.url)) {
    config.headers['X-Auth-Transport'] = 'cookie';
  }

  const method = (config.method || 'GET').toUpperCase();
  if (STATE_CHANGING_METHODS.has(method) && typeof document !== 'undefined') {
    const csrfToken = await ensureCsrfToken();
    if (csrfToken) {
      config.headers['X-CSRF-Token'] = csrfToken;
    }
  }

  return config;
});

type RetryableConfig = AxiosRequestConfig & { _retry?: boolean };

let refreshPromise: Promise<void> | null = null;

async function refreshSession(): Promise<void> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const csrfToken = await ensureCsrfToken();
      const res = await axios.post(
        `${API_BASE_URL}/auth/refresh`,
        {},
        {
          withCredentials: true,
          headers: {
            'Content-Type': 'application/json',
            'X-Auth-Transport': 'cookie',
            ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
          },
          timeout: 30000,
        },
      );
      const nextCsrf = res.headers?.['x-csrf-token'];
      if (typeof nextCsrf === 'string' && nextCsrf) {
        inMemoryCsrfToken = nextCsrf;
      }
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

// Response interceptor — single-flight cookie refresh on 401
api.interceptors.response.use(
  (res) => {
    const nextCsrf = res.headers?.['x-csrf-token'];
    if (typeof nextCsrf === 'string' && nextCsrf) {
      inMemoryCsrfToken = nextCsrf;
    }
    if (res.config?.url?.split('?')[0].endsWith('/auth/logout')) {
      inMemoryCsrfToken = null;
    }
    return res;
  },
  async (error) => {
    const originalConfig = error.config as RetryableConfig | undefined;
    if (
      error.response?.status === 401 &&
      typeof window !== 'undefined' &&
      originalConfig &&
      !originalConfig._retry &&
      !isAuthLifecycleBypassEndpoint(originalConfig.url)
    ) {
      originalConfig._retry = true;
      try {
        await refreshSession();
        return api.request(originalConfig);
      } catch {
        if (!isAuthMeEndpoint(originalConfig.url)) {
          redirectToLoginOnExpiredSession();
        }
      }
    }
    return Promise.reject(error);
  },
);

// Typed fetch helpers
export const fetcher = (url: string) => api.get(url).then((res) => res.data.data);

type PaginatedResponse<T> = {
  data: T[];
  total: number;
  page: number | string;
  limit: number | string;
  totalPages: number;
};

export async function fetchAllPages<T>(url: string): Promise<PaginatedResponse<T>> {
  const pageSize = 100;
  const [path, query = ''] = url.split('?', 2);
  const params = new URLSearchParams(query);
  params.set('page', '1');
  params.set('limit', String(pageSize));

  const firstPage: PaginatedResponse<T> = await fetcher(`${path}?${params.toString()}`);
  const totalPages = Math.ceil(firstPage.total / pageSize);
  const remainingPages = await Promise.all(
    Array.from({ length: Math.max(0, totalPages - 1) }, async (_, index) => {
      params.set('page', String(index + 2));
      const page: PaginatedResponse<T> = await fetcher(`${path}?${params.toString()}`);
      return page;
    }),
  );
  const data = [...firstPage.data, ...remainingPages.flatMap((page) => page.data)];

  return { ...firstPage, data, page: 1, limit: data.length, totalPages: 1 };
}
