import { apiClient } from '../../core/runtime';
import { createTicketService } from '../../core/tickets';

const tickets = createTicketService(apiClient);

Page({
  data: { eventId: '', msg: '' },
  onLoad(query: { id: string }) { this.setData({ eventId: query.id }); },
  scan() {
    wx.scanCode({
      success: async (res: { result: string }) => {
        try {
          await tickets.scanIn(this.data.eventId, res.result);
          this.setData({ msg: '签到成功' });
          wx.showToast({ title: '签到成功' });
        } catch {
          this.setData({ msg: '签到失败:码无效或过期' });
          wx.showToast({ title: '签到失败', icon: 'none' });
        }
      },
      fail: () => wx.showToast({ title: '扫码取消', icon: 'none' }),
    });
  },
});
