import { createAdminApiClient, FetchLike } from '../core/api';
import { createAdminTokenStore } from '../core/auth';
import { config } from '../core/config';

export const tokenStore = createAdminTokenStore(localStorage);

const fetchAdapter: FetchLike = async (url, init) => {
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
};

export const api = createAdminApiClient({
  baseUrl: config.apiBaseUrl,
  getToken: () => tokenStore.get(),
  fetch: fetchAdapter,
  onUnauthorized: () => {
    tokenStore.clear();
    window.location.hash = '#/login';
  },
});

export const uploadFile = async (file: File): Promise<string> => {
  const form = new FormData();
  form.append('files', file);
  const res = await fetch(`${config.apiBaseUrl}/api/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenStore.get() ?? ''}` },
    body: form,
  });
  if (!res.ok) throw new Error('UPLOAD_ERROR');
  const data = (await res.json()) as { urls: string[] };
  return data.urls[0];
};
