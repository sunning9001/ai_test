import { apiClient } from '../../core/runtime';
import { createEventService, Event } from '../../core/events';

const eventsService = createEventService(apiClient);

Page({
  data: { event: null as Event | null },
  async onLoad(query: { id: string }) {
    try {
      const event = await eventsService.getEvent(query.id);
      this.setData({ event });
    } catch {
      wx.showToast({ title: '活动加载失败', icon: 'none' });
    }
  },
  goRegister() {
    const id = this.data.event?.id;
    if (id) wx.navigateTo({ url: `/pages/register/index?id=${id}` });
  },
  goCheckin() {
    const id = this.data.event?.id;
    if (id) wx.navigateTo({ url: `/pages/checkin/index?id=${id}` });
  },
  goReviews() {
    const id = this.data.event?.id;
    if (id) wx.navigateTo({ url: `/pages/reviews/index?id=${id}` });
  },
  goScan() {
    const id = this.data.event?.id;
    if (id) wx.navigateTo({ url: `/pages/scan-in/index?id=${id}` });
  },
});
