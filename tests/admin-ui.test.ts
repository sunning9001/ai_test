import { getEventStatus } from '../admin/core/event-status';
import { formatAdminDateTime, formatAdminTime, fileNameFromUrl } from '../admin/core/format';
import { parseCheckinImages } from '../admin/core/checkins';
import { isSceneExpired } from '../admin/core/tickets';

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
