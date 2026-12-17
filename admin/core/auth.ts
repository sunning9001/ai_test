import { config } from './config';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface AdminTokenStore {
  get(): string | null;
  set(token: string): void;
  clear(): void;
  isLoggedIn(): boolean;
}

export function createAdminTokenStore(storage: StorageLike): AdminTokenStore {
  return {
    get: () => storage.getItem(config.tokenKey),
    set: (t) => storage.setItem(config.tokenKey, t),
    clear: () => storage.removeItem(config.tokenKey),
    isLoggedIn: () => !!storage.getItem(config.tokenKey),
  };
}

const MESSAGES: Record<string, string> = {
  UNAUTHORIZED: '登录已过期,请重新登录',
  INVALID_CREDENTIALS: '账号或密码错误',
  VALIDATION: '输入有误,请检查',
  NOT_FOUND: '记录不存在',
  ALREADY_VERIFIED: '该报名码已核销',
  INVALID_TOKEN: '报名码无效',
  INVALID_SCENE_CODE: '现场码无效或已过期',
  WRONG_EVENT: '现场码不属于该活动',
  NOT_REGISTERED: '书友未报名该活动',
  UPLOAD_ERROR: '文件上传失败或过大',
};

export function adminMessageForError(code: string): string {
  return MESSAGES[code] ?? `操作失败(${code})`;
}
