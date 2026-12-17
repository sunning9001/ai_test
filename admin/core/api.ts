export type FetchLike = (
  url: string,
  init?: RequestInit,
) => Promise<{ status: number; data: unknown }>;

export class AdminApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export interface AdminApiClient {
  get(path: string): Promise<unknown>;
  post(path: string, body: unknown): Promise<unknown>;
  put(path: string, body: unknown): Promise<unknown>;
}

export function createAdminApiClient(opts: {
  baseUrl: string;
  getToken: () => string | null;
  fetch: FetchLike;
  onUnauthorized?: () => void;
}): AdminApiClient {
  const call = async (method: string, path: string, body?: unknown): Promise<unknown> => {
    const token = opts.getToken();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await opts.fetch(`${opts.baseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (res.status >= 200 && res.status < 300) return res.data;
    if (res.status === 401) opts.onUnauthorized?.();
    const err = (res.data as { error?: { code?: string; message?: string } })?.error;
    throw new AdminApiError(res.status, err?.code ?? 'HTTP_ERROR', err?.message ?? `HTTP ${res.status}`);
  };
  return {
    get: (p) => call('GET', p),
    post: (p, b) => call('POST', p, b),
    put: (p, b) => call('PUT', p, b),
  };
}
