import { config } from '../admin/core/config';
it('配置含 apiBaseUrl', () => {
  expect(config.apiBaseUrl).toMatch(/^https?:\/\//);
});
