import request from 'supertest';
import { app } from '../src/app';

it('预检请求返回 204 且允许 Authorization 头', async () => {
  const res = await request(app)
    .options('/api/events')
    .set('Origin', 'http://localhost:5174')
    .set('Access-Control-Request-Method', 'POST')
    .set('Access-Control-Request-Headers', 'authorization,content-type');
  expect(res.status).toBe(204);
  expect(res.headers['access-control-allow-origin']).toBe('*');
  expect(res.headers['access-control-allow-headers']).toMatch(/Authorization/i);
  expect(res.headers['access-control-allow-methods']).toMatch(/PUT/);
});

it('普通请求带 CORS 响应头', async () => {
  const res = await request(app).get('/health').set('Origin', 'http://localhost:5174');
  expect(res.status).toBe(200);
  expect(res.headers['access-control-allow-origin']).toBe('*');
});
