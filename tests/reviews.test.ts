import request from 'supertest';
import { signToken } from '../src/auth';
import { app } from '../src/app';
import { makeAdmin, makeEvent, makeUser, prisma, resetDb } from './helpers';

const adminToken = (id: string) => signToken({ sub: id, role: 'admin' });
const memberToken = (id: string) => signToken({ sub: id, role: 'member' });

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await prisma.$disconnect();
});

it('admin 保存回顾返回 200 且落库;书友读取 200', async () => {
  const admin = await makeAdmin();
  const event = await makeEvent(admin.id);
  const payload = {
    photos: ['/uploads/a.jpg'],
    pptFiles: ['/uploads/slide.pptx'],
    processText: '本期流程回顾',
  };

  const save = await request(app)
    .put(`/api/events/${event.id}/review`)
    .set('Authorization', `Bearer ${adminToken(admin.id)}`)
    .send(payload);
  expect(save.status).toBe(200);
  expect(save.body.processText).toBe('本期流程回顾');

  const member = await makeUser();
  const read = await request(app)
    .get(`/api/events/${event.id}/review`)
    .set('Authorization', `Bearer ${memberToken(member.id)}`);
  expect(read.status).toBe(200);
  expect(read.body.photos).toEqual(['/uploads/a.jpg']);
});

it('书友保存回顾返回 403', async () => {
  const admin = await makeAdmin();
  const event = await makeEvent(admin.id);
  const member = await makeUser();
  const res = await request(app)
    .put(`/api/events/${event.id}/review`)
    .set('Authorization', `Bearer ${memberToken(member.id)}`)
    .send({ photos: [], pptFiles: [], processText: 'x' });
  expect(res.status).toBe(403);
});

it('admin 上传文件返回可访问 url,GET 该 url 返回 200', async () => {
  const admin = await makeAdmin();
  const upload = await request(app)
    .post('/api/upload')
    .set('Authorization', `Bearer ${adminToken(admin.id)}`)
    .attach('files', Buffer.from('hello'), 'hello.txt');
  expect(upload.status).toBe(200);
  expect(upload.body.urls).toHaveLength(1);
  const url = upload.body.urls[0] as string;

  const fetched = await request(app).get(url);
  expect(fetched.status).toBe(200);
  expect(fetched.text).toBe('hello');
});

it('上传超过大小上限的文件返回 400', async () => {
  const admin = await makeAdmin();
  const { env } = require('../src/env');
  const big = Buffer.alloc(env.UPLOAD_MAX_BYTES + 1, 'x');
  const res = await request(app)
    .post('/api/upload')
    .set('Authorization', `Bearer ${adminToken(admin.id)}`)
    .attach('files', big, 'big.bin');
  expect(res.status).toBe(400);
});

it('书友可上传到 /api/upload/member 并返回 url(I8)', async () => {
  const user = await makeUser();
  const res = await request(app)
    .post('/api/upload/member')
    .set('Authorization', `Bearer ${signToken({ sub: user.id, role: 'member' })}`)
    .attach('files', Buffer.from('img'), 'photo.png');
  expect(res.status).toBe(200);
  expect(res.body.urls).toHaveLength(1);
});

it('未登录不能上传 /api/upload/member', async () => {
  const res = await request(app)
    .post('/api/upload/member')
    .attach('files', Buffer.from('img'), 'photo.png');
  expect(res.status).toBe(401);
});
