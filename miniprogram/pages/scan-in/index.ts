import { apiClient, tokenStore } from '../../core/runtime';
import { createTicketService } from '../../core/tickets';
import { ApiError } from '../../core/api';
import { messageForError } from '../../core/auth';

const tickets = createTicketService(apiClient);

interface ScanResult {
  kind: 'success' | 'error' | 'info';
  text: string;
}

Page({
  data: {
    eventId: '',
    loggedIn: false,
    scanning: false,
    result: null as ScanResult | null,
  },
  onLoad(query: { id?: string }) {
    this.setData({ eventId: query.id || '', loggedIn: tokenStore.isLoggedIn() });
  },
  onShow() {
    this.setData({ loggedIn: tokenStore.isLoggedIn() });
  },
  goLogin() {
    wx.navigateTo({ url: `/pages/register/index?id=${this.data.eventId}` });
  },
  scan() {
    if (this.data.scanning) return;
    if (!tokenStore.isLoggedIn()) {
      this.setData({ loggedIn: false, result: { kind: 'info', text: '请先登录后再扫码签到' } });
      return;
    }
    this.setData({ scanning: true, result: null });
    wx.scanCode({
      success: async (res: { result: string }) => {
        try {
          await tickets.scanIn(this.data.eventId, res.result.trim());
          this.setData({ scanning: false, result: { kind: 'success', text: '签到成功' } });
          wx.showToast({ title: '签到成功' });
        } catch (e) {
          const text = e instanceof ApiError ? messageForError(e.code) : '扫码签到失败，请重试';
          this.setData({ scanning: false, result: { kind: 'error', text } });
          wx.showToast({ title: text, icon: 'none' });
        }
      },
      fail: (err: { errMsg?: string }) => {
        if ((err?.errMsg || '').includes('cancel')) {
          this.setData({ scanning: false });
          wx.showToast({ title: '已取消扫码', icon: 'none' });
        } else {
          this.setData({ scanning: false, result: { kind: 'error', text: '扫码失败，请重试' } });
        }
      },
    });
  },
});
