import { apiClient, tokenStore, uploadImage } from '../../core/runtime';
import {
  createCheckinService,
  loadCheckinPageData,
  buildDayCells,
  initialDay,
  remainingImageSlots,
  DayCell,
  FeedItem,
} from '../../core/checkin';
import { ApiError } from '../../core/api';
import { messageForError } from '../../core/auth';
import { createEventService, Event } from '../../core/events';
import { getEventStatus, EventStatus } from '../../core/event-status';
import { formatTimeRange } from '../../core/format';

const checkins = createCheckinService(apiClient);
const events = createEventService(apiClient);

interface FeedImageView {
  src: string;
  failed: boolean;
}

interface FeedViewItem {
  id?: string;
  day: number;
  content: string;
  images: FeedImageView[];
}

function toFeedView(items: FeedItem[]): FeedViewItem[] {
  return items.map((item) => ({
    ...(item.id ? { id: item.id } : {}),
    day: item.day,
    content: item.content,
    images: item.images.map((src) => ({ src, failed: false })),
  }));
}

function windowHintFor(event: Event, now: Date, canSubmit: boolean): string {
  if (canSubmit) return '';
  return now < event.checkinStart ? '打卡窗口未开放，暂时只能查看' : '打卡窗口已结束，本期打卡仅可查看';
}

Page({
  data: {
    eventId: '',
    loading: true,
    error: false,
    event: null as Event | null,
    status: null as EventStatus | null,
    rangeText: '',
    ruleSummary: '',
    state: '' as '' | 'logged_out' | 'not_registered' | 'ok',
    registrationId: '',
    checkedDays: [] as number[],
    cells: [] as DayCell[],
    day: 1,
    dayChecked: false,
    content: '',
    images: [] as string[],
    submitting: false,
    err: '',
    canSubmit: false,
    windowHint: '',
    feed: [] as FeedViewItem[],
    maxImages: 9,
  },
  onLoad(query: { id?: string }) {
    this.setData({ eventId: query.id || '' });
  },
  onShow() {
    this.load();
  },
  async load() {
    const eventId = this.data.eventId;
    if (!eventId) {
      this.setData({ loading: false, error: true });
      return;
    }
    this.setData({ loading: true, error: false, err: '' });
    try {
      const event = await events.getEvent(eventId);
      const now = new Date();
      const canSubmit = checkins.canSubmit(event, now);
      const data = await loadCheckinPageData(apiClient, eventId, tokenStore.isLoggedIn());
      const day = initialDay(event.checkinDays, data.checkedDays);
      this.setData({
        loading: false,
        error: false,
        event,
        status: getEventStatus(event, now),
        rangeText: formatTimeRange(event.checkinStart, event.checkinEnd),
        ruleSummary: `${event.requireText ? '文字必填' : '文字可选'} · ${
          event.requireImage ? '图片必填' : '图片可选'
        } · 最多${event.maxImages}图`,
        maxImages: event.maxImages,
        state: data.state,
        registrationId: data.registrationId || '',
        checkedDays: data.checkedDays,
        canSubmit,
        windowHint: windowHintFor(event, now, canSubmit),
        day,
        dayChecked: data.checkedDays.indexOf(day) >= 0,
        cells: buildDayCells(event.checkinDays, data.checkedDays, day, canSubmit),
        feed: data.state === 'ok' ? toFeedView(data.feed) : [],
      });
    } catch {
      this.setData({ loading: false, error: true });
    }
  },
  retry() {
    this.load();
  },
  goLogin() {
    const id = this.data.eventId;
    wx.navigateTo({ url: `/pages/register/index?id=${id}` });
  },
  goRegister() {
    const id = this.data.eventId;
    wx.navigateTo({ url: `/pages/register/index?id=${id}` });
  },
  selectDay(e: { currentTarget: { dataset: { day: number } } }) {
    const day = Number(e.currentTarget.dataset.day);
    const cell = this.data.cells.find((c) => c.day === day);
    const event = this.data.event;
    if (!cell || !cell.selectable || !event) return;
    this.setData({
      day,
      dayChecked: cell.checked,
      err: '',
      cells: buildDayCells(event.checkinDays, this.data.checkedDays, day, this.data.canSubmit),
    });
  },
  onContent(e: { detail: { value: string } }) {
    this.setData({ content: e.detail.value });
  },
  chooseImages() {
    const event = this.data.event;
    if (!event) return;
    const remaining = remainingImageSlots(event.maxImages, this.data.images.length);
    if (remaining <= 0) {
      this.setData({ err: '图片数量已达上限' });
      return;
    }
    wx.chooseMedia({
      count: remaining,
      mediaType: ['image'],
      success: (res: { tempFiles: Array<{ tempFilePath: string }> }) => {
        const paths = res.tempFiles.map((f) => f.tempFilePath);
        const next = [...this.data.images, ...paths].slice(0, event.maxImages);
        this.setData({ images: next, err: '' });
      },
    });
  },
  removeImage(e: { currentTarget: { dataset: { index: number } } }) {
    const index = Number(e.currentTarget.dataset.index);
    const images = this.data.images.filter((_, i) => i !== index);
    this.setData({ images, err: '' });
  },
  onFeedImageError(e: { currentTarget: { dataset: { fi: number; ii: number } } }) {
    const fi = Number(e.currentTarget.dataset.fi);
    const ii = Number(e.currentTarget.dataset.ii);
    const feed = this.data.feed.map((item, i) =>
      i === fi
        ? {
            ...item,
            images: item.images.map((img, j) => (j === ii ? { ...img, failed: true } : img)),
          }
        : item,
    );
    this.setData({ feed });
  },
  async submit() {
    if (this.data.submitting) return;
    const { event, day, content, images, registrationId, state, checkedDays, dayChecked, canSubmit } = this.data;
    if (!event) return;
    if (state !== 'ok' || !registrationId) {
      this.setData({ err: '请先报名本期活动' });
      return;
    }
    if (!canSubmit) {
      this.setData({ err: '打卡窗口未开放或已结束' });
      return;
    }
    if (dayChecked) {
      this.setData({ err: '这一天已打卡过了' });
      return;
    }
    const err = checkins.validateCheckin(event, day, content, images);
    if (err) {
      this.setData({ err });
      return;
    }
    this.setData({ submitting: true, err: '' });
    const urls: string[] = [];
    try {
      for (const path of images) urls.push(await uploadImage(path));
    } catch {
      this.setData({ submitting: false, err: messageForError('UPLOAD_ERROR') });
      return;
    }
    try {
      await checkins.submitCheckin(registrationId, day, content, urls);
    } catch (e) {
      const code = e instanceof ApiError ? e.code : 'SUBMIT_FAILED';
      this.setData({ submitting: false, err: messageForError(code) });
      return;
    }
    const nextChecked = checkedDays.indexOf(day) >= 0 ? checkedDays : [...checkedDays, day];
    const nextDay = initialDay(event.checkinDays, nextChecked);
    this.setData({
      submitting: false,
      content: '',
      images: [],
      err: '',
      checkedDays: nextChecked,
      day: nextDay,
      dayChecked: nextChecked.indexOf(nextDay) >= 0,
      cells: buildDayCells(event.checkinDays, nextChecked, nextDay, canSubmit),
    });
    wx.showToast({ title: '打卡成功' });
    try {
      const refreshed = await loadCheckinPageData(apiClient, event.id, true);
      const refreshedDay = initialDay(event.checkinDays, refreshed.checkedDays);
      this.setData({
        checkedDays: refreshed.checkedDays,
        day: refreshedDay,
        dayChecked: refreshed.checkedDays.indexOf(refreshedDay) >= 0,
        cells: buildDayCells(event.checkinDays, refreshed.checkedDays, refreshedDay, canSubmit),
        feed: refreshed.state === 'ok' ? toFeedView(refreshed.feed) : [],
      });
    } catch {
      // 提交已成功；动态流刷新失败时保留本地进度，下次进入页面再刷新。
    }
  },
});
