import { createApiClient, Requester } from './api';
import { createTokenStore, TokenStore } from './auth';
import { config } from './config';

declare const wx: {
  request(opts: Record<string, unknown>): void;
  getStorageSync(key: string): string;
  setStorageSync(key: string, value: string): void;
  removeStorageSync(key: string): void;
};

const storage = {
  getItem: (k: string) => wx.getStorageSync(k) || null,
  setItem: (k: string, v: string) => wx.setStorageSync(k, v),
  removeItem: (k: string) => wx.removeStorageSync(k),
};

export const tokenStore: TokenStore = createTokenStore(storage);

const wxRequester: Requester = (method, url, headers, body) =>
  new Promise((resolve, reject) => {
    wx.request({
      url,
      method,
      header: headers,
      data: body ?? undefined,
      success: (res: { statusCode: number; data: unknown }) =>
        resolve({ status: res.statusCode, data: res.data }),
      fail: reject,
    });
  });

export const apiClient = createApiClient({
  baseUrl: config.baseUrl,
  getToken: () => tokenStore.get(),
  request: wxRequester,
  onUnauthorized: () => tokenStore.clear(),
});
