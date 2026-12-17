import { ApiClient } from './api';

export interface WechatLoginResult {
  token: string;
  user: { id: string; openid?: string; name?: string };
}

export interface RegisterResult {
  ok: boolean;
  needLogin?: boolean;
  qrToken?: string;
  registration?: unknown;
}

export async function ensureLoggedIn(
  isLoggedIn: boolean,
  doLogin: () => Promise<void>,
): Promise<boolean> {
  if (isLoggedIn) return true;
  await doLogin();
  return false;
}

export function createSessionService(client: ApiClient, saveToken: (token: string) => void) {
  return {
    async loginWithWechat(code: string): Promise<WechatLoginResult> {
      const result = (await client.post('/api/auth/wechat', { code })) as WechatLoginResult;
      saveToken(result.token);
      return result;
    },
    async registerIfLoggedIn(
      eventId: string,
      name: string,
      phone: string,
      loggedIn: boolean,
    ): Promise<RegisterResult> {
      if (!loggedIn) return { ok: false, needLogin: true };
      const res = (await client.post(`/api/events/${eventId}/register`, { name, phone })) as {
        registration: unknown;
        qrToken: string;
      };
      return { ok: true, registration: res.registration, qrToken: res.qrToken };
    },
  };
}
