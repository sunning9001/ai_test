import { AppError } from './errors';
import { env } from './env';

const DEV_OPENID = 'dev-openid-local';

export async function getOpenid(code: string): Promise<string> {
  if (env.ALLOW_DEV_WECHAT_LOGIN === 'true' && (!env.WECHAT_APPID || !env.WECHAT_SECRET)) {
    return DEV_OPENID;
  }
  const url =
    'https://api.weixin.qq.com/sns/jscode2session' +
    `?appid=${encodeURIComponent(env.WECHAT_APPID)}` +
    `&secret=${encodeURIComponent(env.WECHAT_SECRET)}` +
    `&js_code=${encodeURIComponent(code)}` +
    '&grant_type=authorization_code';
  const res = await fetch(url);
  const data = (await res.json()) as { openid?: string; errcode?: number };
  if (!data.openid) {
    throw new AppError(401, 'WECHAT_LOGIN_FAILED', 'Failed to get openid');
  }
  return data.openid;
}
