import { AdminApiError } from './api';

export type UploadSender = (
  url: string,
  headers: Record<string, string>,
  file: unknown,
) => Promise<{ status: number; data: unknown }>;

export function createUploader<TFile>(opts: {
  baseUrl: string;
  getToken: () => string | null;
  send: UploadSender;
  onUnauthorized?: () => void;
}): (file: TFile) => Promise<string> {
  return async (file: TFile) => {
    const headers: Record<string, string> = {};
    const token = opts.getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await opts.send(`${opts.baseUrl}/api/upload`, headers, file);
    if (res.status >= 200 && res.status < 300) {
      const data = res.data as { urls?: string[] } | undefined;
      if (!data?.urls || data.urls.length === 0) {
        throw new AdminApiError(500, 'UPLOAD_ERROR', 'Upload returned no url');
      }
      return data.urls[0];
    }
    if (res.status === 401) opts.onUnauthorized?.();
    const err = (res.data as { error?: { code?: string; message?: string } } | undefined)?.error;
    throw new AdminApiError(res.status, err?.code ?? 'UPLOAD_ERROR', err?.message ?? `HTTP ${res.status}`);
  };
}
