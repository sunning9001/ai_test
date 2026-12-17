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
