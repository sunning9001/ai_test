import { createTokenStore, shouldRelogin } from '../miniprogram/core/auth';

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
}

it('token 存取与清除', () => {
  const store = createTokenStore(memoryStorage());
  expect(store.get()).toBeNull();
  store.set('abc');
  expect(store.get()).toBe('abc');
  store.clear();
  expect(store.get()).toBeNull();
});

it('isLoggedIn 依据 token 是否存在', () => {
  const store = createTokenStore(memoryStorage());
  expect(store.isLoggedIn()).toBe(false);
  store.set('abc');
  expect(store.isLoggedIn()).toBe(true);
});

it('shouldRelogin:401 需要重新登录,其它不需要', () => {
  expect(shouldRelogin(401)).toBe(true);
  expect(shouldRelogin(403)).toBe(false);
  expect(shouldRelogin(500)).toBe(false);
});

import { messageForError } from '../miniprogram/core/auth';

it('messageForError 把 API code 映射为可读文案(C5/I9)', () => {
  expect(messageForError('ALREADY_REGISTERED')).toMatch(/已报名/);
  expect(messageForError('NOT_REGISTERED')).toMatch(/未报名/);
  expect(messageForError('INVALID_SCENE_CODE')).toMatch(/过期|无效/);
  expect(messageForError('UNAUTHORIZED')).toMatch(/登录/);
  expect(messageForError('SOMETHING')).toContain('SOMETHING');
});

it('messageForError 覆盖打卡/上传/登录错误码', () => {
  expect(messageForError('ALREADY_CHECKED_IN')).toMatch(/已打卡/);
  expect(messageForError('WECHAT_LOGIN_FAILED')).toMatch(/登录失败/);
  expect(messageForError('CONTENT_REQUIRED')).toMatch(/读后感/);
  expect(messageForError('UPLOAD_ERROR')).toMatch(/上传/);
});

it('messageForError 为提交/报名网络失败兜底中文文案', () => {
  for (const code of ['SUBMIT_FAILED', 'REGISTER_FAILED']) {
    const text = messageForError(code);
    expect(text).toMatch(/失败/);
    expect(text).not.toContain(code);
  }
});
