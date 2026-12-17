import { apiClient, tokenStore } from '../../core/runtime';
import { createSessionService } from '../../core/session';
import { ApiError } from '../../core/api';
import { messageForError } from '../../core/auth';
import { qrMatrix } from '../../core/qr';

const session = createSessionService(apiClient, (t) => tokenStore.set(t));

Page({
  data: { eventId: '', name: '', phone: '', qrToken: '', msg: '' },
  async onLoad(query: { id: string }) {
    this.setData({ eventId: query.id });
  },
  onName(e: { detail: { value: string } }) { this.setData({ name: e.detail.value }); },
  onPhone(e: { detail: { value: string } }) { this.setData({ phone: e.detail.value }); },
  async doRegister() {
    if (!tokenStore.isLoggedIn()) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      return;
    }
    try {
      const result = await session.registerIfLoggedIn(this.data.eventId, this.data.name, this.data.phone, true);
      if (result.ok) {
        this.setData({ msg: '报名成功', qrToken: result.qrToken || '' });
        if (result.qrToken) this.drawQr(result.qrToken);
        wx.showToast({ title: '报名成功' });
      }
    } catch (err) {
      const code = err instanceof ApiError ? err.code : 'REGISTER_FAILED';
      this.setData({ msg: messageForError(code) });
    }
  },
  drawQr(token: string) {
    const { count, cells } = qrMatrix(token);
    const query = wx.createSelectorQuery();
    query.select('#qrCanvas').fields({ node: true, size: true }).exec((res: Array<{ node?: { getContext: (s: string) => CanvasRenderingContext2D }; width: number }>) => {
      if (!res[0]?.node) return;
      const canvas = res[0].node;
      const ctx = canvas.getContext('2d');
      const size = res[0].width;
      const cell = size / count;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = '#000';
      for (let r = 0; r < count; r++) {
        for (let c = 0; c < count; c++) {
          if (cells[r][c]) ctx.fillRect(c * cell, r * cell, cell, cell);
        }
      }
    });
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
