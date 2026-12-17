import { createAdminApiClient, FetchLike } from '../core/api';
import { createAdminTokenStore } from '../core/auth';
import { config } from '../core/config';
import { createUploader } from '../core/upload';

export const tokenStore = createAdminTokenStore(localStorage);

const fetchAdapter: FetchLike = async (url, init) => {
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
};

const onUnauthorized = () => {
  tokenStore.clear();
  window.location.hash = '#/login';
};

export const api = createAdminApiClient({
  baseUrl: config.apiBaseUrl,
  getToken: () => tokenStore.get(),
  fetch: fetchAdapter,
  onUnauthorized,
});

export const uploadFile = createUploader<File>({
  baseUrl: config.apiBaseUrl,
  getToken: () => tokenStore.get(),
  onUnauthorized,
  send: async (url, headers, file) => {
    const form = new FormData();
    form.append('files', file as File);
    const res = await fetch(url, { method: 'POST', headers, body: form });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  },
});
