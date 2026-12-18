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

export function validateRegistrationInput(name: string, phone: string): string | null {
  if (name.trim() === '') return '请填写姓名';
  const trimmedPhone = phone.trim();
  if (trimmedPhone !== '' && !/^\d{11}$/.test(trimmedPhone)) {
    return '请输入 11 位手机号';
  }
  return null;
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
