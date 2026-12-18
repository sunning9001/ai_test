import { config } from './config';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface TokenStore {
  get(): string | null;
  set(token: string): void;
  clear(): void;
  isLoggedIn(): boolean;
}

export function createTokenStore(storage: StorageLike): TokenStore {
  return {
    get: () => storage.getItem(config.tokenKey),
    set: (token) => storage.setItem(config.tokenKey, token),
    clear: () => storage.removeItem(config.tokenKey),
    isLoggedIn: () => !!storage.getItem(config.tokenKey),
  };
}

export function shouldRelogin(status: number): boolean {
  return status === 401;
}

const ERROR_MESSAGES: Record<string, string> = {
  ALREADY_REGISTERED: '您已报名本期活动',
  NOT_REGISTERED: '您尚未报名本期活动',
  NOT_THIS_EVENT: '您不是本期书友',
  INVALID_SCENE_CODE: '签到码无效或已过期',
  WRONG_EVENT: '签到码不属于本期活动',
  CHECKIN_CLOSED: '打卡已结束',
  CHECKIN_NOT_OPEN: '打卡尚未开始',
  UNAUTHORIZED: '登录已过期,请重新登录',
  ALREADY_CHECKED_IN: '这一天已打卡过了',
  WECHAT_LOGIN_FAILED: '登录失败,请重试',
  CONTENT_REQUIRED: '请填写读后感文字',
  IMAGE_REQUIRED: '请上传至少一张图片',
  TOO_MANY_IMAGES: '图片数量超过上限',
  UPLOAD_ERROR: '图片上传失败,请重试',
  SUBMIT_FAILED: '提交失败,请重试',
  REGISTER_FAILED: '报名失败,请重试',
  INVALID_DAY: '打卡天数无效',
};

export function messageForError(code: string): string {
  return ERROR_MESSAGES[code] ?? `操作失败(${code})`;
}
