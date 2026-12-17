import { apiClient } from '../../core/runtime';
import { createReviewService, Review } from '../../core/reviews';

const reviews = createReviewService(apiClient);

Page({
  data: { review: null as Review | null },
  async onLoad(query: { id: string }) {
    try {
      const review = await reviews.getReview(query.id);
      this.setData({ review });
    } catch {
      wx.showToast({ title: '加载失败', icon: 'none' });
    }
  },
  previewImage(e: { currentTarget: { dataset: { url: string } } }) {
    wx.previewImage({ current: e.currentTarget.dataset.url, urls: this.data.review?.photos || [] });
  },
});
