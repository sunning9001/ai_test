import request from 'supertest';
import { app } from '../src/app';

it('GET /health 返回 ok', async () => {
  const res = await request(app).get('/health');
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ status: 'ok' });
});
