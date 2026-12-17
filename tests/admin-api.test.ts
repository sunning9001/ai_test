import { AdminApiError, createAdminApiClient, FetchLike } from '../admin/core/api';

function fetchReturning(status: number, data: unknown, log: Array<{ url: string; init?: RequestInit }>): FetchLike {
  return async (url, init) => {
    log.push({ url, init });
    return { status, data };
  };
}

it('有 token 时注入 Bearer', async () => {
  const log: Array<{ url: string; init?: RequestInit }> = [];
  const client = createAdminApiClient({ baseUrl: 'http://api', getToken: () => 'tok', fetch: fetchReturning(200, { ok: true }, log) });
  await client.get('/api/events');
  const headers = log[0].init?.headers as Record<string, string>;
  expect(headers.Authorization).toBe('Bearer tok');
});

it('401 触发 onUnauthorized', async () => {
  const log: Array<{ url: string; init?: RequestInit }> = [];
  const onUnauthorized = jest.fn();
  const client = createAdminApiClient({ baseUrl: 'http://api', getToken: () => 'tok', fetch: fetchReturning(401, { error: { code: 'UNAUTHORIZED', message: 'no' } }, log), onUnauthorized });
  await expect(client.get('/api/events')).rejects.toBeInstanceOf(AdminApiError);
  expect(onUnauthorized).toHaveBeenCalledTimes(1);
});

it('错误映射为 AdminApiError', async () => {
  const log: Array<{ url: string; init?: RequestInit }> = [];
  const client = createAdminApiClient({ baseUrl: 'http://api', getToken: () => null, fetch: fetchReturning(400, { error: { code: 'VALIDATION', message: 'bad' } }, log) });
  await expect(client.post('/api/events', {})).rejects.toMatchObject({ code: 'VALIDATION', status: 400 });
});

it('2xx 返回 data', async () => {
  const log: Array<{ url: string; init?: RequestInit }> = [];
  const client = createAdminApiClient({ baseUrl: 'http://api', getToken: () => null, fetch: fetchReturning(200, { ok: 1 }, log) });
  expect(await client.get('/x')).toEqual({ ok: 1 });
});
