import { apiClient } from '../../core/runtime';
import { createEventService, Event } from '../../core/events';
import { getEventStatus, EventStatus } from '../../core/event-status';
import { formatTimeRange, formatDateTime } from '../../core/format';
import { ApiError } from '../../core/api';

const eventsService = createEventService(apiClient);

Page({
  data: {
    eventId: '',
    loading: true,
    error: false,
    notFound: false,
    event: null as Event | null,
    status: null as EventStatus | null,
    rangeText: '',
    eventDateText: '',
    ruleTags: [] as string[],
  },
  onLoad(query: { id?: string }) {
    const eventId = query.id || '';
    this.setData({ eventId });
    if (!eventId) {
      this.setData({ loading: false, notFound: true });
      return;
    }
    this.load();
  },
  async load() {
    const eventId = this.data.eventId;
    if (!eventId) {
      this.setData({ loading: false, notFound: true });
      return;
    }
    this.setData({ loading: true, error: false, notFound: false });
    try {
      const event = await eventsService.getEvent(eventId);
      const ruleTags = [
        event.requireText ? '文字必填' : '文字可选',
        event.requireImage ? '图片必填' : '图片可选',
        `最多${event.maxImages}图`,
      ];
      this.setData({
        loading: false,
        event,
        status: getEventStatus(event, new Date()),
        rangeText: formatTimeRange(event.checkinStart, event.checkinEnd),
        eventDateText: formatDateTime(event.eventDate),
        ruleTags,
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        this.setData({ loading: false, notFound: true });
        return;
      }
      this.setData({ loading: false, error: true });
    }
  },
  retry() {
    this.load();
  },
  backToList() {
    wx.reLaunch({ url: '/pages/events/index' });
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
