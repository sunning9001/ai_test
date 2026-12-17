import { config } from '../miniprogram/core/config';

it('配置含 baseUrl', () => {
  expect(config.baseUrl).toMatch(/^https?:\/\//);
});
