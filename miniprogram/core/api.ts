export type Requester = (
  method: string,
  url: string,
  headers: Record<string, string>,
  body: unknown,
) => Promise<{ status: number; data: unknown } & Record<string, unknown>>;

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export interface ApiClientOptions {
  baseUrl: string;
  getToken: () => string | null;
  request: Requester;
  onUnauthorized?: () => void;
}

export interface ApiClient {
  get(path: string): Promise<unknown>;
  post(path: string, body: unknown): Promise<unknown>;
  put(path: string, body: unknown): Promise<unknown>;
}

export function createApiClient(opts: ApiClientOptions): ApiClient {
  const call = async (method: string, path: string, body?: unknown): Promise<unknown> => {
    const token = opts.getToken();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await opts.request(method, `${opts.baseUrl}${path}`, headers, body);
    if (res.status >= 200 && res.status < 300) {
      return res.data;
    }
    if (res.status === 401) opts.onUnauthorized?.();
    const err = (res.data as { error?: { code?: string; message?: string } })?.error;
    throw new ApiError(res.status, err?.code ?? 'HTTP_ERROR', err?.message ?? `HTTP ${res.status}`);
  };

  return {
    get: (path) => call('GET', path),
    post: (path, body) => call('POST', path, body),
    put: (path, body) => call('PUT', path, body),
  };
}
