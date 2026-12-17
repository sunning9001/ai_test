import { ApiClient } from './api';

export interface WechatLoginResult {
  token: string;
  user: { id: string; openid?: string; name?: string };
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
    ): Promise<'NEED_LOGIN' | 'OK'> {
      if (!loggedIn) return 'NEED_LOGIN';
      await client.post(`/api/events/${eventId}/register`, { name, phone });
      return 'OK';
    },
  };
}
