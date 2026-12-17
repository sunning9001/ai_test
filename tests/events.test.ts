import request from 'supertest';
import { signToken } from '../src/auth';
import { app } from '../src/app';
import { makeAdmin, prisma, resetDb } from './helpers';

const adminToken = (id: string) => signToken({ sub: id, role: 'admin' });
const memberToken = signToken({ sub: 'u1', role: 'member' });

function daysLater(start: Date, days: number): Date {
  return new Date(start.getTime() + days * 24 * 3600 * 1000);
}

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await prisma.$disconnect();
});

function validEventPayload(start: Date, end: Date) {
  return {
    title: '本期共读',
    description: '读书会活动',
    location: '无锡',
    checkinStart: start.toISOString(),
    checkinEnd: end.toISOString(),
    checkinDays: 14,
    requireText: true,
    requireImage: false,
    maxImages: 9,
    eventDate: end.toISOString(),
  };
}

it('admin 建活动带全部字段返回 201 且落库', async () => {
  const admin = await makeAdmin();
  const start = new Date('2026-12-20T00:00:00Z');
  const payload = validEventPayload(start, daysLater(start, 14));
  const res = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${adminToken(admin.id)}`)
    .send(payload);

  expect(res.status).toBe(201);
  expect(res.body.checkinDays).toBe(14);
  expect(res.body.maxImages).toBe(9);
  expect(await prisma.event.count()).toBe(1);
});

it('非 admin 建活动返回 403', async () => {
  const start = new Date('2026-12-20T00:00:00Z');
  const res = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${memberToken}`)
    .send(validEventPayload(start, daysLater(start, 14)));
  expect(res.status).toBe(403);
});

it('checkinEnd 与 checkinDays 跨度不符返回 400', async () => {
  const admin = await makeAdmin();
  const start = new Date('2026-12-20T00:00:00Z');
  const payload = validEventPayload(start, daysLater(start, 7));
  const res = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${adminToken(admin.id)}`)
    .send(payload);
  expect(res.status).toBe(400);
});

it('admin 编辑活动返回 200 且字段更新;非 admin 403', async () => {
  const admin = await makeAdmin();
  const start = new Date('2026-12-20T00:00:00Z');
  const created = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${adminToken(admin.id)}`)
    .send(validEventPayload(start, daysLater(start, 14)));

  const updated = await request(app)
    .put(`/api/events/${created.body.id}`)
    .set('Authorization', `Bearer ${adminToken(admin.id)}`)
    .send({ ...validEventPayload(start, daysLater(start, 14)), title: '新标题', maxImages: 5 });
  expect(updated.status).toBe(200);
  expect(updated.body.title).toBe('新标题');

  const forbidden = await request(app)
    .put(`/api/events/${created.body.id}`)
    .set('Authorization', `Bearer ${memberToken}`)
    .send(validEventPayload(start, daysLater(start, 14)));
  expect(forbidden.status).toBe(403);
});

it('列表与详情返回 200 且含打卡规则字段', async () => {
  const admin = await makeAdmin();
  const start = new Date('2026-12-20T00:00:00Z');
  const created = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${adminToken(admin.id)}`)
    .send(validEventPayload(start, daysLater(start, 14)));

  const list = await request(app).get('/api/events');
  expect(list.status).toBe(200);
  expect(list.body).toHaveLength(1);
  expect(list.body[0]).toHaveProperty('checkinDays', 14);

  const detail = await request(app).get(`/api/events/${created.body.id}`);
  expect(detail.status).toBe(200);
  expect(detail.body.requireText).toBe(true);
});
