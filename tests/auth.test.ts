import bcrypt from 'bcryptjs';
import request from 'supertest';
import { app } from '../src/app';
import { prisma, resetDb } from './helpers';

beforeEach(async () => {
  await resetDb();
  await prisma.admin.create({
    data: { username: 'admin', passwordHash: bcrypt.hashSync('secret123', 10) },
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

it('正确账号密码返回 token', async () => {
  const res = await request(app)
    .post('/api/auth/admin/login')
    .send({ username: 'admin', password: 'secret123' });
  expect(res.status).toBe(200);
  expect(typeof res.body.token).toBe('string');
});

it('错误密码返回 401', async () => {
  const res = await request(app)
    .post('/api/auth/admin/login')
    .send({ username: 'admin', password: 'wrong' });
  expect(res.status).toBe(401);
});

it('不带 token 访问受保护路由返回 401', async () => {
  const res = await request(app).get('/api/admin/ping');
  expect(res.status).toBe(401);
});

it('书友 token 访问 admin 路由返回 403', async () => {
  const memberToken = require('jsonwebtoken').sign(
    { sub: 'u1', role: 'member' },
    process.env.JWT_SECRET || 'dev-secret-change-me',
  );
  const res = await request(app)
    .get('/api/admin/ping')
    .set('Authorization', `Bearer ${memberToken}`);
  expect(res.status).toBe(403);
});
