import { createAdminApiClient, FetchLike } from '../admin/core/api';

type Call = { method: string; url: string; body?: unknown };
function clientWith(status: number, data: unknown, log: Call[]) {
  const fetch: FetchLike = async (url, init) => {
    log.push({ method: init?.method || 'GET', url, body: init?.body ? JSON.parse(init.body as string) : undefined });
    return { status, data };
  };
  return createAdminApiClient({ baseUrl: 'http://api', getToken: () => 't', fetch });
}

describe('dto (Task 3)', () => {
  it('normalizeEvent 把 ISO 日期转 Date', () => {
    const { normalizeEvent } = require('../admin/core/dto');
    const e = normalizeEvent({
      id: 'e1', title: 'x', description: '', location: '',
      checkinStart: '2026-12-01T00:00:00.000Z', checkinEnd: '2026-12-15T00:00:00.000Z',
      eventDate: '2026-12-15T00:00:00.000Z', checkinDays: 14, requireText: true, requireImage: false, maxImages: 9,
    });
    expect(e.checkinStart).toBeInstanceOf(Date);
    expect(e.checkinStart.toISOString()).toBe('2026-12-01T00:00:00.000Z');
  });
});

describe('events service (Task 3)', () => {
  const raw = { id: 'e1', title: '共读', description: '', location: '', checkinStart: '2026-12-01T00:00:00.000Z', checkinEnd: '2026-12-15T00:00:00.000Z', eventDate: '2026-12-15T00:00:00.000Z', checkinDays: 14, requireText: true, requireImage: false, maxImages: 9 };
  it('list/get/create/update 调对路径', async () => {
    const { createEventAdminService } = require('../admin/core/events');
    const log: Call[] = [];
    const svc = createEventAdminService(clientWith(200, [raw], log));
    await svc.list(); expect(log[0]).toMatchObject({ method: 'GET', url: 'http://api/api/events' });
    const svc2 = createEventAdminService(clientWith(200, raw, log));
    await svc2.get('e1'); expect(log[1].url).toBe('http://api/api/events/e1');
    const svc3 = createEventAdminService(clientWith(201, raw, log));
    await svc3.create(raw); expect(log[2]).toMatchObject({ method: 'POST', url: 'http://api/api/events' });
    const svc4 = createEventAdminService(clientWith(200, raw, log));
    await svc4.update('e1', raw); expect(log[3]).toMatchObject({ method: 'PUT', url: 'http://api/api/events/e1' });
  });
});

describe('registrations & checkins (Task 4)', () => {
  it('listRegistrations 调对路径', async () => {
    const { createRegistrationAdminService } = require('../admin/core/registrations');
    const log: Call[] = [];
    const svc = createRegistrationAdminService(clientWith(200, [], log));
    await svc.list('e1');
    expect(log[0]).toMatchObject({ method: 'GET', url: 'http://api/api/events/e1/registrations' });
  });
  it('listEventCheckins 调对路径', async () => {
    const { createCheckinAdminService } = require('../admin/core/checkins');
    const log: Call[] = [];
    const svc = createCheckinAdminService(clientWith(200, [], log));
    await svc.listEvent('e1');
    expect(log[0]).toMatchObject({ method: 'GET', url: 'http://api/api/admin/events/e1/checkins' });
  });
});

describe('reviews & upload (Task 5)', () => {
  it('saveReview 调 PUT /api/events/:id/review', async () => {
    const { createReviewAdminService } = require('../admin/core/reviews');
    const log: Call[] = [];
    const svc = createReviewAdminService(clientWith(200, {}, log), async () => '/uploads/a.png');
    await svc.saveReview('e1', { photos: [], pptFiles: [], processText: '流程' });
    expect(log[0]).toMatchObject({ method: 'PUT', url: 'http://api/api/events/e1/review' });
  });
  it('uploadFile 返回 url', async () => {
    const { createReviewAdminService } = require('../admin/core/reviews');
    const log: Call[] = [];
    const svc = createReviewAdminService(clientWith(200, {}, log), async () => '/uploads/x.png');
    expect(await svc.uploadFile('/tmp/a.png')).toBe('/uploads/x.png');
  });
});

describe('tickets (Task 6)', () => {
  it('verify 返回数据;sceneCode 调对路径', async () => {
    const { createTicketAdminService } = require('../admin/core/tickets');
    const log: Call[] = [];
    const svc = createTicketAdminService(clientWith(200, { status: 'ok' }, log));
    const r = await svc.verify('tok'); expect(r).toMatchObject({ status: 'ok' });
    expect(log[0]).toMatchObject({ method: 'POST', url: 'http://api/api/tickets/verify', body: { token: 'tok' } });
    const svc2 = createTicketAdminService(clientWith(200, { sceneToken: 's', expiresAt: 'x' }, log));
    const sc = await svc2.sceneCode('e1'); expect(sc.sceneToken).toBe('s');
    expect(log[1]).toMatchObject({ method: 'POST', url: 'http://api/api/events/e1/scene-code' });
  });
});

describe('review backfill (I3)', () => {
  it('getReview 调 GET /api/events/:id/review 并返回已有内容', async () => {
    const { createReviewAdminService } = require('../admin/core/reviews');
    const log: Call[] = [];
    const svc = createReviewAdminService(
      clientWith(200, { photos: ['/uploads/a.png'], pptFiles: ['/uploads/b.pptx'], processText: '流程' }, log),
      async () => '/uploads/x.png',
    );
    const r = await svc.getReview('e1');
    expect(log[0]).toMatchObject({ method: 'GET', url: 'http://api/api/events/e1/review' });
    expect(r).toEqual({ photos: ['/uploads/a.png'], pptFiles: ['/uploads/b.pptx'], processText: '流程' });
  });
});

describe('event window validation (I6)', () => {
  it('validateEventWindow 跨度匹配且日期有效返回 null', () => {
    const { validateEventWindow } = require('../admin/core/events');
    expect(validateEventWindow({
      checkinStart: new Date('2026-12-01T00:00:00.000Z'),
      checkinEnd: new Date('2026-12-15T00:00:00.000Z'),
      eventDate: new Date('2026-12-15T10:00:00.000Z'),
      checkinDays: 14,
    })).toBeNull();
  });
  it('validateEventWindow 跨度不等于天数返回 INVALID_CHECKIN_WINDOW', () => {
    const { validateEventWindow } = require('../admin/core/events');
    expect(validateEventWindow({
      checkinStart: new Date('2026-12-01T00:00:00.000Z'),
      checkinEnd: new Date('2026-12-10T00:00:00.000Z'),
      eventDate: new Date('2026-12-10T10:00:00.000Z'),
      checkinDays: 14,
    })).toBe('INVALID_CHECKIN_WINDOW');
  });
  it('validateEventWindow 结束早于或等于开始返回 INVALID_CHECKIN_WINDOW', () => {
    const { validateEventWindow } = require('../admin/core/events');
    expect(validateEventWindow({
      checkinStart: new Date('2026-12-15T00:00:00.000Z'),
      checkinEnd: new Date('2026-12-01T00:00:00.000Z'),
      eventDate: new Date('2026-12-15T10:00:00.000Z'),
      checkinDays: 14,
    })).toBe('INVALID_CHECKIN_WINDOW');
  });
  it('validateEventWindow 无效日期返回 VALIDATION', () => {
    const { validateEventWindow } = require('../admin/core/events');
    expect(validateEventWindow({
      checkinStart: new Date('not-a-date'),
      checkinEnd: new Date('2026-12-15T00:00:00.000Z'),
      eventDate: new Date('2026-12-15T10:00:00.000Z'),
      checkinDays: 14,
    })).toBe('VALIDATION');
  });
});

describe('admin asset url resolution', () => {
  it('resolveAdminAssetUrl 把相对上传路径拼到后端地址', () => {
    const { resolveAdminAssetUrl } = require('../admin/core/assets');
    expect(resolveAdminAssetUrl('/uploads/a.png', 'http://localhost:3000')).toBe('http://localhost:3000/uploads/a.png');
    expect(resolveAdminAssetUrl('/uploads/a.png', 'http://api.test/')).toBe('http://api.test/uploads/a.png');
    expect(resolveAdminAssetUrl('https://cdn.test/a.png', 'http://localhost:3000')).toBe('https://cdn.test/a.png');
    expect(resolveAdminAssetUrl('', 'http://localhost:3000')).toBe('');
  });
});
