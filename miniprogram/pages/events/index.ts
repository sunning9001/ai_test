import { apiClient } from '../../core/runtime';
import { createEventService, Event } from '../../core/events';
import { getEventStatus, EventStatus } from '../../core/event-status';
import { formatDateBlock, formatTimeRange } from '../../core/format';

const eventsService = createEventService(apiClient);

interface EventCard extends Event {
  status: EventStatus;
  block: { top: string; bottom: string; full: string };
  rangeText: string;
}

Page({
  data: { loading: true, error: false, events: [] as EventCard[] },
  onLoad() {
    this.load();
  },
  async load() {
    this.setData({ loading: true, error: false });
    try {
      const events = (await eventsService.listEvents()).map((event) => ({
        ...event,
        status: getEventStatus(event, new Date()),
        block: formatDateBlock(event.eventDate),
        rangeText: formatTimeRange(event.checkinStart, event.checkinEnd),
      }));
      this.setData({ events, loading: false });
    } catch {
      this.setData({ loading: false, error: true });
    }
  },
  openDetail(e: { currentTarget: { dataset: { id: string } } }) {
    wx.navigateTo({ url: `/pages/event-detail/index?id=${e.currentTarget.dataset.id}` });
  },
});
