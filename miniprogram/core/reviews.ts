import { ApiClient } from './api';

export interface Review {
  photos: string[];
  pptFiles: string[];
  processText: string;
}

export function isEmptyReview(review: Pick<Review, 'photos' | 'pptFiles' | 'processText'>): boolean {
  const photos = review.photos || [];
  const pptFiles = review.pptFiles || [];
  return photos.length === 0 && pptFiles.length === 0 && (review.processText || '').trim() === '';
}

export function createReviewService(client: ApiClient) {
  return {
    async getReview(eventId: string): Promise<Review> {
      return (await client.get(`/api/events/${eventId}/review`)) as Review;
    },
  };
}
