import { createApiClient, Requester } from './api';
import { createTokenStore, TokenStore } from './auth';
import { config } from './config';
import { createUploadService } from './upload';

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
  onUnauthorized: () => {
    tokenStore.clear();
    wx.showToast({ title: '登录已过期,请重新登录', icon: 'none' });
    wx.reLaunch({ url: '/pages/register/index' });
  },
});

const uploadService = createUploadService((url, filePath) =>
  new Promise((resolve, reject) => {
    wx.uploadFile({
      url: `${config.baseUrl}${url}`,
      filePath,
      name: 'files',
      header: { Authorization: `Bearer ${tokenStore.get() ?? ''}` },
      success: (res: { statusCode: number; data: string }) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(JSON.parse(res.data) as { urls: string[] });
        } else {
          reject(new Error(`upload failed ${res.statusCode}`));
        }
      },
      fail: reject,
    });
  }),
);

export const uploadImage = uploadService.uploadImage;
