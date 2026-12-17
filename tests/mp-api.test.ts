import {
  ApiError,
  createApiClient,
  Requester,
} from '../miniprogram/core/api';

function makeRequester(status: number, data: unknown): Requester {
  return jest.fn(async (method, url, headers, body) => {
    return { status, data, method, url, headers, body };
  });
}

it('有 token 时注入 Authorization: Bearer', async () => {
  const request = makeRequester(200, { ok: true });
  const client = createApiClient({ baseUrl: 'http://api', getToken: () => 'tok-123', request });
  await client.get('/api/events');
  expect(request).toHaveBeenCalledWith(
    'GET',
    'http://api/api/events',
    expect.objectContaining({ Authorization: 'Bearer tok-123' }),
    undefined,
  );
});

it('401 触发 onUnauthorized 回调', async () => {
  const request = makeRequester(401, { error: { code: 'UNAUTHORIZED', message: 'no' } });
  const onUnauthorized = jest.fn();
  const client = createApiClient({ baseUrl: 'http://api', getToken: () => 'tok', request, onUnauthorized });
  await expect(client.get('/api/me/registrations')).rejects.toBeInstanceOf(ApiError);
  expect(onUnauthorized).toHaveBeenCalledTimes(1);
});

it('错误响应映射为 ApiError(带 code/message/status)', async () => {
  const request = makeRequester(400, { error: { code: 'VALIDATION', message: 'bad' } });
  const client = createApiClient({ baseUrl: 'http://api', getToken: () => null, request });
  await expect(client.post('/api/events', {})).rejects.toMatchObject({
    code: 'VALIDATION',
    message: 'bad',
    status: 400,
  });
});

it('2xx 返回 data', async () => {
  const request = makeRequester(201, { id: 'e1' });
  const client = createApiClient({ baseUrl: 'http://api', getToken: () => null, request });
  const data = await client.post('/api/events', { title: 'x' });
  expect(data).toEqual({ id: 'e1' });
});
