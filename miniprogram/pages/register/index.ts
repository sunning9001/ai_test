import { apiClient, tokenStore } from '../../core/runtime';
import { createSessionService, validateRegistrationInput } from '../../core/session';
import { ApiError } from '../../core/api';
import { messageForError } from '../../core/auth';
import { qrMatrix } from '../../core/qr';

const session = createSessionService(apiClient, (t) => tokenStore.set(t));

Page({
  data: {
    eventId: '',
    loggedIn: false,
    name: '',
    phone: '',
    qrToken: '',
    alreadyRegistered: false,
    submitting: false,
    loggingIn: false,
    msg: '',
  },
  onLoad(query: { id?: string }) {
    this.setData({ eventId: query.id || '', loggedIn: tokenStore.isLoggedIn() });
  },
  onShow() {
    this.setData({ loggedIn: tokenStore.isLoggedIn() });
  },
  onName(e: { detail: { value: string } }) {
    this.setData({ name: e.detail.value, msg: '' });
  },
  onPhone(e: { detail: { value: string } }) {
    this.setData({ phone: e.detail.value, msg: '' });
  },
  async doLogin() {
    if (this.data.loggingIn) return;
    this.setData({ loggingIn: true, msg: '' });
    try {
      const loginRes = await new Promise<{ code: string }>((resolve, reject) => {
        wx.login({ success: resolve, fail: reject });
      });
      await session.loginWithWechat(loginRes.code);
      this.setData({ loggedIn: true, loggingIn: false, msg: '' });
      wx.showToast({ title: '已登录' });
    } catch (err) {
      const code = err instanceof ApiError ? err.code : 'WECHAT_LOGIN_FAILED';
      this.setData({ loggingIn: false, msg: messageForError(code) });
    }
  },
  async doRegister() {
    if (this.data.submitting) return;
    if (!tokenStore.isLoggedIn()) {
      this.setData({ loggedIn: false, msg: '请先登录' });
      return;
    }
    const { eventId, name, phone } = this.data;
    if (!eventId) {
      this.setData({ msg: '缺少活动 ID' });
      return;
    }
    const invalid = validateRegistrationInput(name, phone);
    if (invalid) {
      this.setData({ msg: invalid });
      return;
    }
    this.setData({ submitting: true, msg: '' });
    try {
      const result = await session.registerIfLoggedIn(eventId, name.trim(), phone.trim(), true);
      if (result.ok) {
        const token = result.qrToken || '';
        this.setData({ submitting: false, msg: '报名成功', qrToken: token }, () => {
          if (token) {
            wx.nextTick(() => {
              if (this.data.qrToken) this.drawQr(this.data.qrToken);
            });
          }
        });
        wx.showToast({ title: '报名成功' });
      } else {
        this.setData({ submitting: false, msg: '请先登录' });
      }
    } catch (err) {
      const code = err instanceof ApiError ? err.code : 'REGISTER_FAILED';
      if (code === 'ALREADY_REGISTERED') {
        this.setData({ submitting: false, alreadyRegistered: true, qrToken: '', msg: '' });
      } else {
        this.setData({ submitting: false, msg: messageForError(code) });
      }
    }
  },
  backToEvent() {
    const id = this.data.eventId;
    wx.navigateBack({
      delta: 1,
      fail: () => {
        if (id) wx.redirectTo({ url: `/pages/event-detail/index?id=${id}` });
        else wx.reLaunch({ url: '/pages/events/index' });
      },
    });
  },
  drawQr(token: string) {
    const { count, cells } = qrMatrix(token);
    const query = wx.createSelectorQuery();
    query
      .select('#qrCanvas')
      .fields({ node: true, size: true })
      .exec(
        (
          res: Array<{
            node?: { width: number; height: number; getContext: (s: string) => CanvasRenderingContext2D };
            width: number;
          }>,
        ) => {
          const info = res[0];
          const canvas = info?.node;
          if (!canvas || !info.width) return;
          const ctx = canvas.getContext('2d');
          const dpr = (wx.getWindowInfo ? wx.getWindowInfo().pixelRatio : wx.getSystemInfoSync().pixelRatio) || 1;
          const size = info.width;
          canvas.width = size * dpr;
          canvas.height = size * dpr;
          ctx.scale(dpr, dpr);
          const quiet = 2;
          const total = count + quiet * 2;
          const cell = size / total;
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, size, size);
          ctx.fillStyle = '#000';
          for (let r = 0; r < count; r++) {
            for (let c = 0; c < count; c++) {
              if (cells[r][c]) ctx.fillRect((c + quiet) * cell, (r + quiet) * cell, cell, cell);
            }
          }
        },
      );
  },
});
