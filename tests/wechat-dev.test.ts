const OLD_ENV = { ...process.env };
const OLD_FETCH = global.fetch;

afterEach(() => {
  process.env = { ...OLD_ENV };
  global.fetch = OLD_FETCH;
  jest.resetModules();
});

it('开发模式允许本地微信登录:未配齐凭证时返回稳定的本地 openid', async () => {
  process.env.ALLOW_DEV_WECHAT_LOGIN = 'true';
  process.env.WECHAT_APPID = '';
  process.env.WECHAT_SECRET = '';
  jest.resetModules();
  const { getOpenid } = require('../src/wechat') as { getOpenid: (code: string) => Promise<string> };
  expect(await getOpenid('code-1')).toBe('dev-openid-local');
  expect(await getOpenid('code-2')).toBe('dev-openid-local');
});

it('未开启开发模式时不会走本地兜底', async () => {
  process.env.ALLOW_DEV_WECHAT_LOGIN = '';
  process.env.WECHAT_APPID = '';
  process.env.WECHAT_SECRET = '';
  global.fetch = jest.fn(async () => ({ json: async () => ({ errcode: 40013 }) })) as unknown as typeof fetch;
  jest.resetModules();
  const { getOpenid } = require('../src/wechat') as { getOpenid: (code: string) => Promise<string> };
  await expect(getOpenid('code-1')).rejects.toMatchObject({ status: 401, code: 'WECHAT_LOGIN_FAILED' });
});
