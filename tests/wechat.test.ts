import request from 'supertest';
import { app } from '../src/app';
import { getOpenid } from '../src/wechat';
import { prisma, resetDb } from './helpers';

jest.mock('../src/wechat', () => ({
  getOpenid: jest.fn(),
}));

const mockedGetOpenid = getOpenid as jest.MockedFunction<typeof getOpenid>;

beforeEach(async () => {
  await resetDb();
  mockedGetOpenid.mockReset();
});

afterAll(async () => {
  await prisma.$disconnect();
});

it('首次微信登录创建用户并返回 member token', async () => {
  mockedGetOpenid.mockResolvedValue('openid-abc');
  const res = await request(app)
    .post('/api/auth/wechat')
    .send({ code: 'code-1', name: '张三', phone: '13900000000' });

  expect(res.status).toBe(200);
  expect(typeof res.body.token).toBe('string');
  expect(res.body.user.openid).toBe('openid-abc');
  const users = await prisma.user.findMany({ where: { openid: 'openid-abc' } });
  expect(users).toHaveLength(1);
});

it('同 openid 再次登录复用同一用户,不重复创建', async () => {
  mockedGetOpenid.mockResolvedValue('openid-abc');
  const body = { code: 'code-1', name: '张三', phone: '13900000000' };
  const first = await request(app).post('/api/auth/wechat').send(body);
  const second = await request(app).post('/api/auth/wechat').send({ ...body, code: 'code-2' });

  expect(first.body.user.id).toBe(second.body.user.id);
  expect(await prisma.user.count({ where: { openid: 'openid-abc' } })).toBe(1);
});
