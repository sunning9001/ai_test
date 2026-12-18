import fs from 'fs';
import path from 'path';
import ts from 'typescript';
import { getEventStatus } from '../miniprogram/core/event-status';
import {
  formatMonthDay,
  formatDateTime,
  formatTimeRange,
  formatDateBlock,
  fileNameFromUrl,
} from '../miniprogram/core/format';
import { createApiClient, Requester } from '../miniprogram/core/api';
import {
  loadCheckinPageData,
  parseFeed,
  buildDayCells,
  initialDay,
  remainingImageSlots,
} from '../miniprogram/core/checkin';
import { validateRegistrationInput } from '../miniprogram/core/session';
import { isEmptyReview } from '../miniprogram/core/reviews';

describe('getEventStatus', () => {
  const base = {
    checkinStart: new Date(2026, 11, 1, 0, 0),
    checkinEnd: new Date(2026, 11, 14, 23, 59),
  };

  it('按时间返回即将开始/共读中/已结束及色系', () => {
    expect(getEventStatus(base, new Date(2026, 10, 30))).toEqual({ key: 'upcoming', label: '即将开始', tone: 'lemon' });
    expect(getEventStatus(base, new Date(2026, 11, 1, 0, 0))).toEqual({ key: 'ongoing', label: '共读中', tone: 'mint' });
    expect(getEventStatus(base, new Date(2026, 11, 14, 23, 59))).toEqual({ key: 'ongoing', label: '共读中', tone: 'mint' });
    expect(getEventStatus(base, new Date(2026, 11, 15, 0, 0))).toEqual({ key: 'ended', label: '已结束', tone: 'neutral' });
  });
});

describe('format helpers', () => {
  it('中文日期、时间、区间与日期块', () => {
    expect(formatMonthDay(new Date(2026, 11, 18))).toBe('12月18日');
    expect(formatDateTime(new Date(2026, 11, 18, 9, 5))).toBe('12月18日 09:05');
    expect(formatTimeRange(new Date(2026, 11, 1), new Date(2026, 11, 14))).toBe('12月1日 – 12月14日');
    expect(formatDateBlock(new Date(2026, 0, 5))).toEqual({ top: '1月', bottom: '05', full: '1月5日' });
  });

  it('fileNameFromUrl 提取文件名并容错', () => {
    expect(fileNameFromUrl('/uploads/ppt/demo.pptx')).toBe('demo.pptx');
    expect(fileNameFromUrl('https://cdn.test/a/b/c.png?x=1')).toBe('c.png');
    expect(fileNameFromUrl('')).toBe('');
  });
});

function clientWith(log: string[], routes: Record<string, unknown>) {
  const request: Requester = async (method, url) => {
    const pathname = new URL(url).pathname;
    log.push(`${method} ${pathname}`);
    return { status: 200, data: routes[pathname] ?? [] };
  };
  return createApiClient({ baseUrl: 'http://api', getToken: () => 't', request });
}

describe('checkin page data', () => {
  it('未登录零请求；未报名只请求我的报名且不请求动态流', async () => {
    const log: string[] = [];
    const client = clientWith(log, { '/api/me/registrations': [{ id: 'r-other', eventId: 'e-other' }] });
    await expect(loadCheckinPageData(client, 'e1', false)).resolves.toEqual({
      state: 'logged_out', checkedDays: [], feed: [],
    });
    expect(log).toEqual([]);

    log.length = 0;
    await expect(loadCheckinPageData(client, 'e1', true)).resolves.toEqual({
      state: 'not_registered', checkedDays: [], feed: [],
    });
    expect(log).toEqual(['GET /api/me/registrations']);
  });

  it('已报名时读取本人打卡与动态流并解析图片', async () => {
    const log: string[] = [];
    const client = clientWith(log, {
      '/api/me/registrations': [{ id: 'r1', eventId: 'e1' }],
      '/api/registrations/r1/checkins': [{ id: 'c0', day: 2, content: 'ok', images: '[]' }],
      '/api/events/e1/checkins': [{ id: 'c1', day: 2, content: '读后感', images: '["/uploads/a.png"]' }],
    });
    const data = await loadCheckinPageData(client, 'e1', true);
    expect(data.state).toBe('ok');
    expect(data.registrationId).toBe('r1');
    expect(data.checkedDays).toEqual([2]);
    expect(data.feed).toEqual([
      { id: 'c1', day: 2, content: '读后感', images: [expect.stringContaining('/uploads/a.png')] },
    ]);
    expect(log).toEqual([
      'GET /api/me/registrations',
      'GET /api/registrations/r1/checkins',
      'GET /api/events/e1/checkins',
    ]);
  });

  it('parseFeed 容错非法 JSON/空值并解析相对路径', () => {
    expect(parseFeed(null)).toEqual([]);
    expect(parseFeed([{ id: 'c1', day: 3, content: 'hi', images: 'not-json' }], 'http://api')).toEqual([
      { id: 'c1', day: 3, content: 'hi', images: [] },
    ]);
    expect(
      parseFeed([{ day: 2, content: 'x', images: '["/uploads/a.png","https://cdn.test/b.png"]' }], 'http://api')[0].images,
    ).toEqual(['http://api/uploads/a.png', 'https://cdn.test/b.png']);
  });

  it('14 天格子/初始日/剩余图片槽位', () => {
    expect(buildDayCells(3, [2], 2, true)).toEqual([
      { day: 1, checked: false, selected: false, selectable: true },
      { day: 2, checked: true, selected: true, selectable: true },
      { day: 3, checked: false, selected: false, selectable: true },
    ]);
    expect(buildDayCells(2, [], 1, false).every((c) => !c.selectable)).toBe(true);
    expect(initialDay(3, [1, 3])).toBe(2);
    expect(initialDay(3, [1, 2, 3])).toBe(1);
    expect(remainingImageSlots(3, 1)).toBe(2);
    expect(remainingImageSlots(3, 5)).toBe(0);
  });
});

describe('validateRegistrationInput', () => {
  it('姓名必填、手机号选填但填了须 11 位数字', () => {
    expect(validateRegistrationInput('', '')).toBe('请填写姓名');
    expect(validateRegistrationInput(' 张三 ', '')).toBeNull();
    expect(validateRegistrationInput('张三', '13800138000')).toBeNull();
    expect(validateRegistrationInput('张三', '138')).toBe('请输入 11 位手机号');
    expect(validateRegistrationInput('张三', '138 0013 8000')).toBe('请输入 11 位手机号');
  });
});

describe('isEmptyReview', () => {
  it('无照片、无 PPT 且文字为空白时为空', () => {
    expect(isEmptyReview({ photos: [], pptFiles: [], processText: '   ' })).toBe(true);
    expect(isEmptyReview({ photos: ['/uploads/a.png'], pptFiles: [], processText: '' })).toBe(false);
    expect(isEmptyReview({ photos: [], pptFiles: [], processText: '流程' })).toBe(false);
  });
});

describe('checkin page lifecycle', () => {
  it('首次显示只加载一次，返回页面后 onShow 重新加载', () => {
    const source = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/checkin/index.ts'), 'utf8');
    const js = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2018 },
    }).outputText;
    const stubRequire = (id: string) => {
      if (id.endsWith('core/runtime')) {
        return { apiClient: {}, tokenStore: { isLoggedIn: () => false }, uploadImage: jest.fn() };
      }
      if (id.endsWith('core/checkin')) return { createCheckinService: () => ({}) };
      if (id.endsWith('core/events')) return { createEventService: () => ({}) };
      if (id.endsWith('core/auth')) return { messageForError: () => '' };
      return {};
    };
    let config: any;
    const run = new Function('require', 'Page', 'module', 'exports', js);
    run(stubRequire, (c: any) => { config = c; }, { exports: {} }, {});
    expect(config).toBeDefined();
    const page: any = {
      data: { ...config.data },
      ...config,
      setData(patch: any, cb?: () => void) {
        Object.assign(this.data, patch);
        cb?.();
      },
      load: jest.fn(),
    };
    page.onLoad({ id: 'e1' });
    page.onShow();
    expect(page.load).toHaveBeenCalledTimes(1);
    page.onShow();
    expect(page.load).toHaveBeenCalledTimes(2);
  });
});
