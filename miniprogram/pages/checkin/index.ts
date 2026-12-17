import { apiClient } from '../../core/runtime';
import { createCheckinService } from '../../core/checkin';
import { createEventService, Event } from '../../core/events';

const checkins = createCheckinService(apiClient);
const events = createEventService(apiClient);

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
      this.setData({ feed: feed as unknown[] });
    } catch {
      wx.showToast({ title: '加载失败', icon: 'none' });
    }
  },
  onDay(e: { detail: { value: number } }) { this.setData({ day: Number(e.detail.value) }); },
  onContent(e: { detail: { value: string } }) { this.setData({ content: e.detail.value }); },
  chooseImages() {
    wx.chooseMedia({ count: 9, mediaType: ['image'], success: (res: { tempFiles: Array<{ tempFilePath: string }> }) => {
      this.setData({ images: res.tempFiles.map((f) => f.tempFilePath) });
    }});
  },
  async submit() {
    const { event, day, content, images } = this.data;
    if (!event) return;
    const err = checkins.validateCheckin(event, day, content, images);
    if (err) { this.setData({ err }); return; }
    const registrations = await apiClient.get('/api/me/registrations') as Array<{ id: string; eventId: string }>;
    const reg = registrations.find((r) => r.eventId === event.id);
    if (!reg) { this.setData({ err: '请先报名' }); return; }
    try {
      await checkins.submitCheckin(reg.id, day, content, images);
      wx.showToast({ title: '打卡成功' });
      const feed = await checkins.listEventCheckins(event.id);
      this.setData({ feed: feed as unknown[], err: '' });
    } catch {
      this.setData({ err: '提交失败或已打过卡' });
    }
  },
});
