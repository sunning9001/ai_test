import { getEventStatus } from '../miniprogram/core/event-status';
import {
  formatMonthDay,
  formatDateTime,
  formatTimeRange,
  formatDateBlock,
  fileNameFromUrl,
} from '../miniprogram/core/format';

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
