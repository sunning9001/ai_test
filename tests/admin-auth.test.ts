import { adminMessageForError, createAdminTokenStore } from '../admin/core/auth';

function storage() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
}

it('token 存取清除与 isLoggedIn', () => {
  const s = createAdminTokenStore(storage());
  expect(s.isLoggedIn()).toBe(false);
  s.set('t'); expect(s.get()).toBe('t'); expect(s.isLoggedIn()).toBe(true);
  s.clear(); expect(s.get()).toBeNull();
});

it('adminMessageForError 映射错误码', () => {
  expect(adminMessageForError('UNAUTHORIZED')).toMatch(/登录/);
  expect(adminMessageForError('ALREADY_VERIFIED')).toMatch(/已核销/);
  expect(adminMessageForError('NOPE')).toContain('NOPE');
});
