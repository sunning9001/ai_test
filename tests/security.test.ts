import request from 'supertest';
import { signRegistrationToken, signToken } from '../src/auth';
import { app } from '../src/app';
import { signSceneToken } from '../src/services/ticket';
import { makeAdmin, makeEvent, makeRegistration, makeUser, prisma, resetDb } from './helpers';

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await prisma.$disconnect();
});

it('报名码 token 不能当身份 token 访问 /api/me/registrations(必须 401)', async () => {
  const admin = await makeAdmin();
  const user = await makeUser();
  const event = await makeEvent(admin.id);
  const reg = await makeRegistration(event.id, user.id);
  const regToken = signRegistrationToken(reg.id);

  const res = await request(app)
    .get('/api/me/registrations')
    .set('Authorization', `Bearer ${regToken}`);
  expect(res.status).toBe(401);
});

it('现场码 token 不能当身份 token 访问 /api/me/registrations(必须 401)', async () => {
  const admin = await makeAdmin();
  const event = await makeEvent(admin.id);
  const sceneToken = signSceneToken(event.id, new Date(Date.now() + 60000));

  const res = await request(app)
    .get('/api/me/registrations')
    .set('Authorization', `Bearer ${sceneToken}`);
  expect(res.status).toBe(401);
});

it('身份 token 不能被当作报名码验票(必须 400)', async () => {
  const admin = await makeAdmin();
  const user = await makeUser();
  const authToken = signToken({ sub: user.id, role: 'member' });

  const res = await request(app)
    .post('/api/tickets/verify')
    .set('Authorization', `Bearer ${signToken({ sub: admin.id, role: 'admin' })}`)
    .send({ token: authToken });
  expect(res.status).toBe(400);
});

it('报名码 token 不能当现场码用于自助签到(必须 400)', async () => {
  const admin = await makeAdmin();
  const user = await makeUser();
  const event = await makeEvent(admin.id);
  const reg = await makeRegistration(event.id, user.id);
  const regToken = signRegistrationToken(reg.id);

  const res = await request(app)
    .post(`/api/events/${event.id}/scan-in`)
    .set('Authorization', `Bearer ${signToken({ sub: user.id, role: 'member' })}`)
    .send({ sceneToken: regToken });
  expect(res.status).toBe(400);
});
