import { apiClient, tokenStore } from '../../core/runtime';
import { createCheckinService, dayFromPickerIndex } from '../../core/checkin';
import { ApiError } from '../../core/api';
import { messageForError } from '../../core/auth';
import { uploadImage } from '../../core/runtime';
import { createEventService, Event } from '../../core/events';
import { resolveAssetUrl } from '../../core/assets';

const checkins = createCheckinService(apiClient);
const events = createEventService(apiClient);

function parseFeedImages(raw?: string): string[] {
  if (!raw) return [];
  try {
    return (JSON.parse(raw) as string[]).map((u) => resolveAssetUrl(u));
  } catch {
    return [];
  }
}

Page({
  data: {
    eventId: '', event: null as Event | null, day: 1, content: '', images: [] as string[],
    days: [] as number[], feed: [] as unknown[], canSubmit: false, err: '',
  },
  async onLoad(query: { id: string }) {
    this.setData({ eventId: query.id });
    try {
      const event = await events.getEvent(query.id);
      const days = Array.from({ length: event.checkinDays }, (_, i) => i + 1);
      this.setData({
        event, days,
        canSubmit: checkins.canSubmit(event, new Date()),
      });
      const feed = await checkins.listEventCheckins(query.id);
      const parsed = (feed as Array<{ images?: string }>).map((c) => ({
        ...c,
        images: parseFeedImages(c.images),
      }));
      this.setData({ feed: parsed as unknown[] });
    } catch {
      wx.showToast({ title: '加载失败', icon: 'none' });
    }
  },
  onDay(e: { detail: { value: number } }) {
    this.setData({ day: dayFromPickerIndex(Number(e.detail.value), this.data.days) });
  },
  onContent(e: { detail: { value: string } }) { this.setData({ content: e.detail.value }); },
  chooseImages() {
    wx.chooseMedia({ count: Math.min(9, this.data.event?.maxImages ?? 9), mediaType: ['image'], success: (res: { tempFiles: Array<{ tempFilePath: string }> }) => {
      this.setData({ images: res.tempFiles.map((f) => f.tempFilePath) });
    }});
  },
  async submit() {
    if (!tokenStore.isLoggedIn()) {
      this.setData({ err: '请先登录' });
      return;
    }
    const { event, day, content, images } = this.data;
    if (!event) return;
    const err = checkins.validateCheckin(event, day, content, images);
    if (err) { this.setData({ err }); return; }
    try {
      const urls: string[] = [];
      for (const path of images) urls.push(await uploadImage(path));
      const registrations = await apiClient.get('/api/me/registrations') as Array<{ id: string; eventId: string }>;
      const reg = registrations.find((r) => r.eventId === event.id);
      if (!reg) { this.setData({ err: '请先报名本期活动' }); return; }
      await checkins.submitCheckin(reg.id, day, content, urls);
      wx.showToast({ title: '打卡成功' });
      const feed = await checkins.listEventCheckins(event.id);
      const parsed = (feed as Array<{ images?: string }>).map((c) => ({
        ...c,
        images: parseFeedImages(c.images),
      }));
      this.setData({ feed: parsed as unknown[], err: '', images: [] });
    } catch (e) {
      const code = e instanceof ApiError ? e.code : 'SUBMIT_FAILED';
      this.setData({ err: messageForError(code) });
    }
  },
});
