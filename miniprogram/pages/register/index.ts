import { apiClient, tokenStore } from '../../core/runtime';
import { createSessionService } from '../../core/session';
import { createEventService } from '../../core/events';

const session = createSessionService(apiClient, (t) => tokenStore.set(t));
const events = createEventService(apiClient);

Page({
  data: { eventId: '', name: '', phone: '', qrToken: '', msg: '' },
  async onLoad(query: { id: string }) {
    this.setData({ eventId: query.id });
    if (tokenStore.isLoggedIn()) {
      try { await events.getEvent(query.id); } catch { /* ignore */ }
    }
  },
  onName(e: { detail: { value: string } }) { this.setData({ name: e.detail.value }); },
  onPhone(e: { detail: { value: string } }) { this.setData({ phone: e.detail.value }); },
  async doRegister() {
    if (!tokenStore.isLoggedIn()) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      return;
    }
    const result = await session.registerIfLoggedIn(this.data.eventId, this.data.name, this.data.phone, true);
    if (result === 'OK') {
      this.setData({ msg: '报名成功' });
      wx.showToast({ title: '报名成功' });
    }
  },
  async doLogin() {
    try {
      const loginRes = await new Promise<{ code: string }>((resolve, reject) => {
        wx.login({ success: resolve, fail: reject });
      });
      await session.loginWithWechat(loginRes.code);
      wx.showToast({ title: '已登录' });
    } catch {
      wx.showToast({ title: '登录失败', icon: 'none' });
    }
  },
});
