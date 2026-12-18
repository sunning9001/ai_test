import { getEventStatus } from '../admin/core/event-status';
import { formatAdminDateTime, formatAdminTime, fileNameFromUrl } from '../admin/core/format';
import { parseCheckinImages } from '../admin/core/checkins';
import { isSceneExpired } from '../admin/core/tickets';
import { isActiveRun, activeSceneForEvent } from '../admin/core/scan';
import { isReviewSaveDisabled } from '../admin/core/reviews';

describe('admin event status', () => {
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

describe('admin format helpers', () => {
  it('本地化日期时间与无效日期兜底', () => {
    expect(formatAdminDateTime(new Date(2026, 11, 18, 9, 5))).toBe('12月18日 09:05');
    expect(formatAdminDateTime(new Date('bad'))).toBe('—');
  });

  it('ISO 时间格式化为本地 HH:mm，无效输入返回 —', () => {
    expect(formatAdminTime(new Date(2026, 11, 18, 9, 5).toISOString())).toBe('09:05');
    expect(formatAdminTime('bad')).toBe('—');
  });

  it('fileNameFromUrl 提取文件名并容错', () => {
    expect(fileNameFromUrl('/uploads/ppt/demo.pptx')).toBe('demo.pptx');
    expect(fileNameFromUrl('https://cdn.test/a/b/c.png?x=1')).toBe('c.png');
    expect(fileNameFromUrl('')).toBe('');
  });
});

describe('admin checkin parse & scene expiry', () => {
  it('parseCheckinImages 对空值/坏 JSON/混合项容错', () => {
    expect(parseCheckinImages(null)).toEqual([]);
    expect(parseCheckinImages('not-json')).toEqual([]);
    expect(parseCheckinImages('{"a":1}')).toEqual([]);
    expect(parseCheckinImages('["/uploads/a.png", 1, "", "/uploads/b.png"]')).toEqual(['/uploads/a.png', '/uploads/b.png']);
  });

  it('isSceneExpired 到期时刻即过期，非法时间按过期处理', () => {
    const at = new Date(2026, 11, 18, 9, 15).getTime();
    expect(isSceneExpired(new Date(at).toISOString(), at - 1)).toBe(false);
    expect(isSceneExpired(new Date(at).toISOString(), at)).toBe(true);
    expect(isSceneExpired('not-a-date', at)).toBe(true);
  });
});

describe('scan run guards & scene ownership', () => {
  it('取消或新一次验票后旧 run 的异步结果失效', () => {
    expect(isActiveRun(1, 1)).toBe(true);
    expect(isActiveRun(1, 2)).toBe(false);
  });

  it('仅展示当前活动 ID 生成的现场码', () => {
    const scene = { eventId: 'e1', img: 'data:image/gif;base64,x', expiresAt: '2026-12-18T09:15:00.000Z' };
    expect(activeSceneForEvent(scene, ' e1 ')).toBe(scene);
    expect(activeSceneForEvent(scene, 'e2')).toBeNull();
    expect(activeSceneForEvent(null, 'e1')).toBeNull();
  });
});

describe('review save guard', () => {
  it('加载失败/保存中/上传中/缺活动 ID 时禁用保存', () => {
    expect(isReviewSaveDisabled({ eventId: 'e1', saving: false, uploading: false, loadFailed: false })).toBe(false);
    expect(isReviewSaveDisabled({ eventId: 'e1', saving: false, uploading: false, loadFailed: true })).toBe(true);
    expect(isReviewSaveDisabled({ eventId: 'e1', saving: true, uploading: false, loadFailed: false })).toBe(true);
    expect(isReviewSaveDisabled({ eventId: 'e1', saving: false, uploading: true, loadFailed: false })).toBe(true);
    expect(isReviewSaveDisabled({ eventId: '  ', saving: false, uploading: false, loadFailed: false })).toBe(true);
  });
});
