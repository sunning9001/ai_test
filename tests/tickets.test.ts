import request from 'supertest';
import { signToken, signRegistrationToken } from '../src/auth';
import { app } from '../src/app';
import { signSceneToken } from '../src/services/ticket';
import { makeAdmin, makeEvent, makeRegistration, makeUser, prisma, resetDb } from './helpers';

const adminToken = (id: string) => signToken({ sub: id, role: 'admin' });
const memberToken = (id: string) => signToken({ sub: id, role: 'member' });

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await prisma.$disconnect();
});

it('admin 验票成功标记 checkedIn;重复验票返回 already 且不改时间', async () => {
  const admin = await makeAdmin();
  const user = await makeUser();
  const event = await makeEvent(admin.id);
  const reg = await makeRegistration(event.id, user.id);
  const token = signRegistrationToken(reg.id);

  const first = await request(app)
    .post('/api/tickets/verify')
    .set('Authorization', `Bearer ${adminToken(admin.id)}`)
    .send({ token });
  expect(first.status).toBe(200);
  expect(first.body.status).toBe('ok');
  const afterFirst = await prisma.registration.findUniqueOrThrow({ where: { id: reg.id } });
  expect(afterFirst.checkedIn).toBe(true);
  const time1 = afterFirst.checkedInAt?.toISOString();

  const second = await request(app)
    .post('/api/tickets/verify')
    .set('Authorization', `Bearer ${adminToken(admin.id)}`)
    .send({ token });
  expect(second.status).toBe(200);
  expect(second.body.status).toBe('already');
  const afterSecond = await prisma.registration.findUniqueOrThrow({ where: { id: reg.id } });
  expect(afterSecond.checkedInAt?.toISOString()).toBe(time1);
  expect(await prisma.ticketRedemption.count({ where: { registrationId: reg.id } })).toBe(1);
});

it('伪造 token 返回 400', async () => {
  const admin = await makeAdmin();
  const res = await request(app)
    .post('/api/tickets/verify')
    .set('Authorization', `Bearer ${adminToken(admin.id)}`)
    .send({ token: 'forged.token.value' });
  expect(res.status).toBe(400);
});

it('书友扫有效现场码自助签到成功', async () => {
  const admin = await makeAdmin();
  const user = await makeUser();
  const event = await makeEvent(admin.id);
  await makeRegistration(event.id, user.id);
  const sceneToken = signSceneToken(event.id, new Date(Date.now() + 15 * 60 * 1000));

  const res = await request(app)
    .post(`/api/events/${event.id}/scan-in`)
    .set('Authorization', `Bearer ${memberToken(user.id)}`)
    .send({ sceneToken });
  expect(res.status).toBe(200);
  const reg = await prisma.registration.findFirstOrThrow({
    where: { eventId: event.id, userId: user.id },
  });
  expect(reg.checkedIn).toBe(true);
});

it('过期现场码返回 400', async () => {
  const admin = await makeAdmin();
  const user = await makeUser();
  const event = await makeEvent(admin.id);
  await makeRegistration(event.id, user.id);
  const sceneToken = signSceneToken(event.id, new Date(Date.now() - 1000));

  const res = await request(app)
    .post(`/api/events/${event.id}/scan-in`)
    .set('Authorization', `Bearer ${memberToken(user.id)}`)
    .send({ sceneToken });
  expect(res.status).toBe(400);
});

it('admin 生成现场码返回 sceneToken 与过期时间', async () => {
  const admin = await makeAdmin();
  const event = await makeEvent(admin.id);
  const res = await request(app)
    .post(`/api/events/${event.id}/scene-code`)
    .set('Authorization', `Bearer ${adminToken(admin.id)}`)
    .send({ minutes: 15 });
  expect(res.status).toBe(200);
  expect(typeof res.body.sceneToken).toBe('string');
  expect(res.body.expiresAt).toBeDefined();
});

it('非本期活动扫码返回 403', async () => {
  const admin = await makeAdmin();
  const user = await makeUser();
  const eventA = await makeEvent(admin.id, { title: 'A' });
  const eventB = await makeEvent(admin.id, { title: 'B' });
  await makeRegistration(eventA.id, user.id);
  const sceneTokenB = signSceneToken(eventB.id, new Date(Date.now() + 15 * 60 * 1000));

  const res = await request(app)
    .post(`/api/events/${eventB.id}/scan-in`)
    .set('Authorization', `Bearer ${memberToken(user.id)}`)
    .send({ sceneToken: sceneTokenB });
  expect(res.status).toBe(403);
});
