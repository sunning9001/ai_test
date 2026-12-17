import { tokenStore } from '../../core/runtime';
import { createTicketService } from '../../core/tickets';
import { apiClient } from '../../core/runtime';
import { ApiError } from '../../core/api';
import { messageForError } from '../../core/auth';

const tickets = createTicketService(apiClient);

Page({
  data: { eventId: '', msg: '' },
  onLoad(query: { id: string }) { this.setData({ eventId: query.id }); },
  scan() {
    if (!tokenStore.isLoggedIn()) {
      this.setData({ msg: '请先登录再签到' });
      wx.showToast({ title: '请先登录', icon: 'none' });
      return;
    }
    wx.scanCode({
      success: async (res: { result: string }) => {
        try {
          await tickets.scanIn(this.data.eventId, res.result);
          this.setData({ msg: '签到成功' });
          wx.showToast({ title: '签到成功' });
        } catch (e) {
          const code = e instanceof ApiError ? e.code : 'SCAN_FAILED';
          this.setData({ msg: messageForError(code) });
          wx.showToast({ title: messageForError(code), icon: 'none' });
        }
      },
      fail: () => wx.showToast({ title: '扫码取消', icon: 'none' }),
    });
  },
});
