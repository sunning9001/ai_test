import { config } from '../admin/core/config';
it('配置含 apiBaseUrl', () => {
  expect(config.apiBaseUrl).toMatch(/^https?:\/\//);
});

import { resolveApiBaseUrl } from '../admin/core/config';

it('resolveApiBaseUrl 非 Vite 环境回退到 env 或默认(C1)', () => {
  const prev = process.env.API_BASE_URL;
  process.env.API_BASE_URL = 'https://admin.example.com';
  expect(resolveApiBaseUrl()).toBe('https://admin.example.com');
  delete process.env.API_BASE_URL;
  expect(resolveApiBaseUrl()).toBe('http://localhost:3000');
  if (prev !== undefined) process.env.API_BASE_URL = prev;
});
