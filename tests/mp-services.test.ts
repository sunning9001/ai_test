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
    const client = clientReturning(200, [{ id: 'e1' }], log);
    const svc = createEventService(client);
    const events = await svc.listEvents();
    expect(events).toEqual([{ id: 'e1' }]);
    expect(log[0]).toMatchObject({ method: 'GET', url: 'http://api/api/events' });
  });

  it('getEvent 调 GET /api/events/:id', async () => {
    const log: Array<{ method: string; url: string; body: unknown }> = [];
    const client = clientReturning(200, { id: 'e1', title: '共读' }, log);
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
    expect(result).toBe('NEED_LOGIN');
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
