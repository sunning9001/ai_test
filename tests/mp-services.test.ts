import { createApiClient, Requester } from '../miniprogram/core/api';
import { createEventService } from '../miniprogram/core/events';
import { createSessionService } from '../miniprogram/core/session';
import { createCheckinService } from '../miniprogram/core/checkin';
import { createTicketService } from '../miniprogram/core/tickets';
import { createReviewService } from '../miniprogram/core/reviews';

function clientReturning(status: number, data: unknown, log: Array<{ method: string; url: string; body: unknown }>) {
  const request: Requester = async (method, url, _headers, body) => {
    log.push({ method, url, body });
    return { status, data };
  };
  return createApiClient({ baseUrl: 'http://api', getToken: () => 'tok', request });
}

describe('events service', () => {
  it('listEvents 调 GET /api/events 并返回数组', async () => {
    const log: Array<{ method: string; url: string; body: unknown }> = [];
    const client = clientReturning(200, [{ id: 'e1', checkinStart: '2026-12-01T00:00:00.000Z', checkinEnd: '2026-12-15T00:00:00.000Z', eventDate: '2026-12-15T00:00:00.000Z' }], log);
    const svc = createEventService(client);
    const events = await svc.listEvents();
    expect(events[0].id).toBe('e1');
    expect(events[0].checkinStart).toBeInstanceOf(Date);
    expect(log[0]).toMatchObject({ method: 'GET', url: 'http://api/api/events' });
  });

  it('getEvent 调 GET /api/events/:id', async () => {
    const log: Array<{ method: string; url: string; body: unknown }> = [];
    const client = clientReturning(200, { id: 'e1', title: '共读', checkinStart: '2026-12-01T00:00:00.000Z', checkinEnd: '2026-12-15T00:00:00.000Z', eventDate: '2026-12-15T00:00:00.000Z' }, log);
    const svc = createEventService(client);
    expect((await svc.getEvent('e1')).title).toBe('共读');
    expect(log[0].url).toBe('http://api/api/events/e1');
  });
});

describe('session service', () => {
  it('loginWithWechat 调 POST /api/auth/wechat 并返回 token/user', async () => {
    const log: Array<{ method: string; url: string; body: unknown }> = [];
    const client = clientReturning(200, { token: 't1', user: { id: 'u1' } }, log);
    const saveToken = jest.fn();
    const svc = createSessionService(client, saveToken);
    const result = await svc.loginWithWechat('code-x');
    expect(result.token).toBe('t1');
    expect(saveToken).toHaveBeenCalledWith('t1');
    expect(log[0]).toMatchObject({ method: 'POST', url: 'http://api/api/auth/wechat', body: { code: 'code-x' } });
  });

  it('未登录时报名被拦截(ensureLoggedIn 为 false 不调 api)', async () => {
    const log: Array<{ method: string; url: string; body: unknown }> = [];
    const client = clientReturning(200, {}, log);
    const svc = createSessionService(client, jest.fn());
    const result = await svc.registerIfLoggedIn('e1', '张三', '138', false);
    expect(result).toMatchObject({ ok: false, needLogin: true });
    expect(log).toHaveLength(0);
  });
});

describe('checkin service', () => {
  const event = {
    checkinStart: new Date('2026-12-01T00:00:00Z'),
    checkinEnd: new Date('2026-12-15T00:00:00Z'),
    checkinDays: 14,
    requireText: true,
    requireImage: false,
    maxImages: 9,
  };

  it('canSubmit:窗口内 true,窗口外 false', () => {
    const svc = createCheckinService(clientReturning(200, {}, []));
    expect(svc.canSubmit(event, new Date('2026-12-10T00:00:00Z'))).toBe(true);
    expect(svc.canSubmit(event, new Date('2026-11-30T00:00:00Z'))).toBe(false);
    expect(svc.canSubmit(event, new Date('2026-12-16T00:00:00Z'))).toBe(false);
  });

  it('validateCheckin:图片超限/缺文字返回错误,合法返回 null', () => {
    const svc = createCheckinService(clientReturning(200, {}, []));
    expect(svc.validateCheckin(event, 1, 'ok', ['a'.repeat(1), 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'])).toMatch(/图片/);
    expect(svc.validateCheckin(event, 1, '', [])).toMatch(/文字/);
    expect(svc.validateCheckin(event, 5, '补卡', [])).toBeNull();
  });

  it('submitCheckin 调 POST /api/registrations/:id/checkins', async () => {
    const log: Array<{ method: string; url: string; body: unknown }> = [];
    const client = clientReturning(201, { id: 'c1' }, log);
    const svc = createCheckinService(client);
    await svc.submitCheckin('r1', 1, '读后感', []);
    expect(log[0]).toMatchObject({ method: 'POST', url: 'http://api/api/registrations/r1/checkins', body: { day: 1, content: '读后感', images: [] } });
  });
});

describe('ticket service', () => {
  it('scanIn 调 POST /api/events/:id/scan-in', async () => {
    const log: Array<{ method: string; url: string; body: unknown }> = [];
    const client = clientReturning(200, { status: 'ok' }, log);
    const svc = createTicketService(client);
    await svc.scanIn('e1', 'scene-tok');
    expect(log[0]).toMatchObject({ method: 'POST', url: 'http://api/api/events/e1/scan-in', body: { sceneToken: 'scene-tok' } });
  });
});

describe('review service', () => {
  it('getReview 解析 photos/pptFiles 数组', async () => {
    const client = clientReturning(200, { photos: ['/uploads/a.jpg'], pptFiles: [], processText: '流程' }, []);
    const svc = createReviewService(client);
    const review = await svc.getReview('e1');
    expect(review.photos).toEqual(['/uploads/a.jpg']);
  });
});

describe('event normalization (C1)', () => {
  it('normalizeEvent 把 API 的 ISO 字符串日期转为 Date', async () => {
    const { normalizeEvent } = require('../miniprogram/core/events');
    const raw = {
      id: 'e1', title: '共读', description: '', location: '',
      checkinStart: '2026-12-01T00:00:00.000Z',
      checkinEnd: '2026-12-15T00:00:00.000Z',
      eventDate: '2026-12-15T00:00:00.000Z',
      checkinDays: 14, requireText: true, requireImage: false, maxImages: 9,
    };
    const event = normalizeEvent(raw);
    expect(event.checkinStart).toBeInstanceOf(Date);
    expect(event.checkinEnd).toBeInstanceOf(Date);
    const svc = createCheckinService(clientReturning(200, {}, []));
    expect(svc.canSubmit(event, new Date('2026-12-10T00:00:00Z'))).toBe(true);
  });
});

describe('picker day mapping (C2)', () => {
  it('dayFromPickerIndex 把 0-based 下标映射到 1..N 的天数', () => {
    const { dayFromPickerIndex } = require('../miniprogram/core/checkin');
    const days = [1, 2, 3, 14];
    expect(dayFromPickerIndex(0, days)).toBe(1);
    expect(dayFromPickerIndex(2, days)).toBe(3);
    expect(dayFromPickerIndex(3, days)).toBe(14);
  });
});

describe('auth guard (C4/I6)', () => {
  it('ensureLoggedIn: 已登录直接放行,未登录触发登录', async () => {
    const { ensureLoggedIn } = require('../miniprogram/core/session');
    const doLogin = jest.fn(async () => {});
    const result1 = await ensureLoggedIn(true, doLogin);
    expect(result1).toBe(true);
    expect(doLogin).not.toHaveBeenCalled();
    const result2 = await ensureLoggedIn(false, doLogin);
    expect(result2).toBe(false);
    expect(doLogin).toHaveBeenCalledTimes(1);
  });
  it('registerIfLoggedIn 返回后端响应以携带 qrToken(C5/I7)', async () => {
    const log: Array<{ method: string; url: string; body: unknown }> = [];
    const client = clientReturning(201, { registration: { id: 'r1' }, qrToken: 'qr-xyz' }, log);
    const svc = createSessionService(client, jest.fn());
    const res = await svc.registerIfLoggedIn('e1', '张三', '138', true);
    expect(res).toMatchObject({ ok: true, qrToken: 'qr-xyz' });
  });
});

describe('qr matrix (I7)', () => {
  it('qrMatrix 生成方阵布尔矩阵', () => {
    const { qrMatrix } = require('../miniprogram/core/qr');
    const qr = qrMatrix('qr-token-xyz');
    expect(qr.count).toBeGreaterThan(0);
    expect(qr.cells).toHaveLength(qr.count);
    expect(qr.cells[0]).toHaveLength(qr.count);
    expect(typeof qr.cells[0][0]).toBe('boolean');
  });
});

describe('uploadImage (I8)', () => {
  it('uploadImage 用 multipart 上传到 /api/upload/member 返回 url', async () => {
    const { createUploadService } = require('../miniprogram/core/upload');
    const uploadFn = jest.fn(async (_url: string, _path: string) => ({ urls: ['/uploads/x.png'] }));
    const svc = createUploadService(uploadFn);
    const url = await svc.uploadImage('local-temp-path');
    expect(url).toBe('/uploads/x.png');
    expect(uploadFn).toHaveBeenCalledWith('/api/upload/member', 'local-temp-path');
  });
});

describe('resolveAssetUrl (relative upload urls)', () => {
  it('把 /uploads 相对路径解析到后端 baseUrl', () => {
    const { resolveAssetUrl } = require('../miniprogram/core/assets');
    expect(resolveAssetUrl('/uploads/a.png', 'http://localhost:3000')).toBe('http://localhost:3000/uploads/a.png');
    expect(resolveAssetUrl('/uploads/a.png', 'http://api.test/')).toBe('http://api.test/uploads/a.png');
    expect(resolveAssetUrl('uploads/a.png', 'http://api.test')).toBe('http://api.test/uploads/a.png');
  });
  it('已是绝对地址或空值保持不变', () => {
    const { resolveAssetUrl } = require('../miniprogram/core/assets');
    expect(resolveAssetUrl('https://cdn.example.com/a.png', 'http://localhost:3000')).toBe('https://cdn.example.com/a.png');
    expect(resolveAssetUrl('', 'http://localhost:3000')).toBe('');
  });
});
