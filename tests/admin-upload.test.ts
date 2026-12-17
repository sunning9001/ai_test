import { createUploader, UploadSender } from '../admin/core/upload';
import { AdminApiError } from '../admin/core/api';

function senderReturning(status: number, data: unknown, log?: Array<{ url: string; headers: Record<string, string> }>): UploadSender {
  return async (url, headers) => {
    log?.push({ url, headers });
    return { status, data };
  };
}

it('uploader 带 Bearer 上传并返回首个 url (I4)', async () => {
  const log: Array<{ url: string; headers: Record<string, string> }> = [];
  const upload = createUploader<string>({
    baseUrl: 'http://api',
    getToken: () => 'tok',
    send: senderReturning(200, { urls: ['/uploads/x.png'] }, log),
  });
  expect(await upload('/tmp/a.png')).toBe('/uploads/x.png');
  expect(log[0].url).toBe('http://api/api/upload');
  expect(log[0].headers.Authorization).toBe('Bearer tok');
});

it('uploader 401 触发 onUnauthorized 并抛出 UNAUTHORIZED', async () => {
  const onUnauthorized = jest.fn();
  const upload = createUploader<string>({
    baseUrl: 'http://api',
    getToken: () => 'tok',
    send: senderReturning(401, { error: { code: 'UNAUTHORIZED', message: 'no' } }),
    onUnauthorized,
  });
  await expect(upload('/tmp/a.png')).rejects.toMatchObject({ code: 'UNAUTHORIZED', status: 401 });
  expect(onUnauthorized).toHaveBeenCalledTimes(1);
});

it('uploader 非 2xx 抛对应错误码', async () => {
  const upload = createUploader<string>({
    baseUrl: 'http://api',
    getToken: () => 'tok',
    send: senderReturning(400, { error: { code: 'VALIDATION', message: 'too big' } }),
  });
  await expect(upload('/tmp/a.png')).rejects.toBeInstanceOf(AdminApiError);
  await expect(upload('/tmp/a.png')).rejects.toMatchObject({ code: 'VALIDATION' });
});

it('uploader 成功但无 url 时抛 UPLOAD_ERROR', async () => {
  const upload = createUploader<string>({
    baseUrl: 'http://api',
    getToken: () => 'tok',
    send: senderReturning(200, { urls: [] }),
  });
  await expect(upload('/tmp/a.png')).rejects.toMatchObject({ code: 'UPLOAD_ERROR' });
});
