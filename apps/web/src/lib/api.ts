import axios from 'axios';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export const api = axios.create({
  baseURL: `${BASE_URL}/api/v1`,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

// Request interceptor — attach JWT
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('mesob_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor — handle 401
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      const refreshToken = localStorage.getItem('mesob_refresh');
      if (refreshToken) {
        try {
          const res = await axios.post(`${BASE_URL}/api/v1/auth/refresh`, { refreshToken });
          const { accessToken } = res.data.data;
          localStorage.setItem('mesob_token', accessToken);
          error.config.headers.Authorization = `Bearer ${accessToken}`;
          return api.request(error.config);
        } catch {
          localStorage.removeItem('mesob_token');
          localStorage.removeItem('mesob_refresh');
          localStorage.removeItem('mesob_user');
          window.location.href = '/citizen/login';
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
  const pageSize = 500;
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
