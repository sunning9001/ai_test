import request from 'supertest';
import { signToken, verifyRegistrationToken } from '../src/auth';
import { app } from '../src/app';
import { makeAdmin, makeEvent, makeRegistration, makeUser, prisma, resetDb } from './helpers';

const memberToken = (id: string) => signToken({ sub: id, role: 'member' });
const adminToken = (id: string) => signToken({ sub: id, role: 'admin' });

function daysLater(start: Date, days: number): Date {
  return new Date(start.getTime() + days * 24 * 3600 * 1000);
}

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await prisma.$disconnect();
});

async function setupEvent(daysFromNowStart = -1, checkinDays = 14) {
  const admin = await makeAdmin();
  const start = new Date(Date.now() + daysFromNowStart * 86400000);
  const event = await makeEvent(admin.id, {
    checkinStart: start,
    checkinEnd: daysLater(start, checkinDays),
    checkinDays,
  });
  return { admin, event };
}

it('书友报名成功并返回可解析的 qrToken;重复报名 409', async () => {
  const { event } = await setupEvent();
  const user = await makeUser();
  const token = memberToken(user.id);

  const res = await request(app)
    .post(`/api/events/${event.id}/register`)
    .set('Authorization', `Bearer ${token}`)
    .send({ name: '书友', phone: '13800000000' });

  expect(res.status).toBe(201);
  const payload = verifyRegistrationToken(res.body.qrToken);
  expect(payload.registrationId).toBe(res.body.registration.id);

  const dup = await request(app)
    .post(`/api/events/${event.id}/register`)
    .set('Authorization', `Bearer ${token}`)
    .send({ name: '书友', phone: '13800000000' });
  expect(dup.status).toBe(409);
});

it('打卡:第1天 201、同天重复 409、补卡第5天 201、图片超限 400', async () => {
  const { event } = await setupEvent();
  const user = await makeUser();
  const reg = await makeRegistration(event.id, user.id);
  const token = memberToken(user.id);

  const first = await request(app)
    .post(`/api/registrations/${reg.id}/checkins`)
    .set('Authorization', `Bearer ${token}`)
    .send({ day: 1, content: '读后感', images: [] });
  expect(first.status).toBe(201);

  const dup = await request(app)
    .post(`/api/registrations/${reg.id}/checkins`)
    .set('Authorization', `Bearer ${token}`)
    .send({ day: 1, content: 'again', images: [] });
  expect(dup.status).toBe(409);

  const makeup = await request(app)
    .post(`/api/registrations/${reg.id}/checkins`)
    .set('Authorization', `Bearer ${token}`)
    .send({ day: 5, content: '补卡', images: [] });
  expect(makeup.status).toBe(201);

  const over = await request(app)
    .post(`/api/registrations/${reg.id}/checkins`)
    .set('Authorization', `Bearer ${token}`)
    .send({ day: 6, content: 'x', images: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'] });
  expect(over.status).toBe(400);
});

it('书友 A 向书友 B 的报名提交打卡返回 403', async () => {
  const { event } = await setupEvent();
  const userA = await makeUser();
  const userB = await makeUser();
  const regB = await makeRegistration(event.id, userB.id);

  const res = await request(app)
    .post(`/api/registrations/${regB.id}/checkins`)
    .set('Authorization', `Bearer ${memberToken(userA.id)}`)
    .send({ day: 1, content: '越权', images: [] });
  expect(res.status).toBe(403);
});

it('非本期书友读动态流 403;本期书友读 200 且只含本期', async () => {
  const { event } = await setupEvent();
  const member = await makeUser();
  const reg = await makeRegistration(event.id, member.id);
  await prisma.checkin.create({
    data: { registrationId: reg.id, day: 1, content: '本期打卡' },
  });
  const outsider = await makeUser();

  const denied = await request(app)
    .get(`/api/events/${event.id}/checkins`)
    .set('Authorization', `Bearer ${memberToken(outsider.id)}`);
  expect(denied.status).toBe(403);

  const ok = await request(app)
    .get(`/api/events/${event.id}/checkins`)
    .set('Authorization', `Bearer ${memberToken(member.id)}`);
  expect(ok.status).toBe(200);
  expect(ok.body).toHaveLength(1);
  expect(ok.body[0].content).toBe('本期打卡');
});

it('GET /api/me/registrations 返回我的报名', async () => {
  const { event } = await setupEvent();
  const user = await makeUser();
  await makeRegistration(event.id, user.id);

  const res = await request(app)
    .get('/api/me/registrations')
    .set('Authorization', `Bearer ${memberToken(user.id)}`);
  expect(res.status).toBe(200);
  expect(res.body).toHaveLength(1);
  expect(res.body[0].eventId).toBe(event.id);
});

it('打卡窗口未开始(未开窗)提交返回 403', async () => {
  const admin = await makeAdmin();
  const future = new Date(Date.now() + 5 * 86400000);
  const event = await makeEvent(admin.id, {
    checkinStart: future,
    checkinEnd: daysLater(future, 14),
    checkinDays: 14,
  });
  const user = await makeUser();
  const reg = await makeRegistration(event.id, user.id);

  const res = await request(app)
    .post(`/api/registrations/${reg.id}/checkins`)
    .set('Authorization', `Bearer ${memberToken(user.id)}`)
    .send({ day: 1, content: '太早', images: [] });
  expect(res.status).toBe(403);
});

it('打卡窗口结束后提交打卡返回 403', async () => {
  const admin = await makeAdmin();
  const past = new Date(Date.now() - 20 * 86400000);
  const event = await makeEvent(admin.id, {
    checkinStart: past,
    checkinEnd: daysLater(past, 14),
    checkinDays: 14,
  });
  const user = await makeUser();
  const reg = await makeRegistration(event.id, user.id);

  const res = await request(app)
    .post(`/api/registrations/${reg.id}/checkins`)
    .set('Authorization', `Bearer ${memberToken(user.id)}`)
    .send({ day: 1, content: '过期', images: [] });
  expect(res.status).toBe(403);
});

it('admin 可读 /api/admin/events/:id/checkins 全部打卡(I2)', async () => {
  const { admin, event } = await setupEvent();
  const member = await makeUser();
  const reg = await makeRegistration(event.id, member.id);
  await prisma.checkin.create({ data: { registrationId: reg.id, day: 1, content: '书友打卡' } });

  const res = await request(app)
    .get(`/api/admin/events/${event.id}/checkins`)
    .set('Authorization', `Bearer ${adminToken(admin.id)}`);
  expect(res.status).toBe(200);
  expect(res.body).toHaveLength(1);
  expect(res.body[0].content).toBe('书友打卡');
});

it('非 admin 不能读 admin 打卡端点(I2)', async () => {
  const { event } = await setupEvent();
  const member = await makeUser();
  const res = await request(app)
    .get(`/api/admin/events/${event.id}/checkins`)
    .set('Authorization', `Bearer ${memberToken(member.id)}`);
  expect(res.status).toBe(403);
});
