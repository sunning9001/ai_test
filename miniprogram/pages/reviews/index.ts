import { apiClient } from '../../core/runtime';
import { createReviewService, isEmptyReview } from '../../core/reviews';
import { resolveAssetUrl } from '../../core/assets';
import { fileNameFromUrl } from '../../core/format';

const reviews = createReviewService(apiClient);

interface PhotoView {
  url: string;
  failed: boolean;
}

interface PptView {
  url: string;
  name: string;
}

Page({
  data: {
    eventId: '',
    loading: true,
    error: false,
    photos: [] as PhotoView[],
    pptFiles: [] as PptView[],
    processText: '',
    isEmpty: false,
  },
  onLoad(query: { id?: string }) {
    this.setData({ eventId: query.id || '' });
    this.load();
  },
  async load() {
    const eventId = this.data.eventId;
    if (!eventId) {
      this.setData({ loading: false, error: true });
      return;
    }
    this.setData({ loading: true, error: false });
    try {
      const review = await reviews.getReview(eventId);
      const rawPhotos = (review.photos || []).filter(Boolean);
      const rawPpts = (review.pptFiles || []).filter(Boolean);
      const processText = review.processText || '';
      this.setData({
        loading: false,
        error: false,
        photos: rawPhotos.map((u) => ({ url: resolveAssetUrl(u), failed: false })),
        pptFiles: rawPpts.map((u) => ({ url: resolveAssetUrl(u), name: fileNameFromUrl(u) })),
        processText,
        isEmpty: isEmptyReview({ photos: rawPhotos, pptFiles: rawPpts, processText }),
      });
    } catch {
      this.setData({ loading: false, error: true });
    }
  },
  onPhotoError(e: { currentTarget: { dataset: { index: number } } }) {
    const index = Number(e.currentTarget.dataset.index);
    const photos = this.data.photos.map((p, i) => (i === index ? { ...p, failed: true } : p));
    this.setData({ photos });
  },
  previewImage(e: { currentTarget: { dataset: { url: string } } }) {
    const url = e.currentTarget.dataset.url;
    const urls = this.data.photos.filter((p) => !p.failed).map((p) => p.url);
    if (!url) return;
    wx.previewImage({ current: url, urls: urls.length ? urls : [url] });
  },
  openPpt(e: { currentTarget: { dataset: { url: string } } }) {
    const url = e.currentTarget.dataset.url;
    if (!url) return;
    wx.showLoading({ title: '下载中...' });
    wx.downloadFile({
      url,
      success: (res: { statusCode: number; tempFilePath: string }) => {
        wx.hideLoading();
        if (res.statusCode !== 200) {
          wx.showToast({ title: '资料下载失败', icon: 'none' });
          return;
        }
        wx.openDocument({
          filePath: res.tempFilePath,
          showMenu: true,
          fail: () => wx.showToast({ title: '无法打开该资料', icon: 'none' }),
        });
      },
      fail: () => {
        wx.hideLoading();
        wx.showToast({ title: '资料下载失败', icon: 'none' });
      },
    });
  },
});
