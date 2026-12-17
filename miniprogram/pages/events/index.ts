import { apiClient } from '../../core/runtime';
import { createEventService, Event } from '../../core/events';

const eventsService = createEventService(apiClient);

Page({
  data: { events: [] as Event[], loading: true },
  async onLoad() {
    try {
      const events = await eventsService.listEvents();
      this.setData({ events, loading: false });
    } catch {
      this.setData({ loading: false });
      wx.showToast({ title: '活动加载失败', icon: 'none' });
    }
  },
  openDetail(e: { currentTarget: { dataset: { id: string } } }) {
    wx.navigateTo({ url: `/pages/event-detail/index?id=${e.currentTarget.dataset.id}` });
  },
});
