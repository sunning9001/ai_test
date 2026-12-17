import { ApiClient } from './api';

export interface Review {
  photos: string[];
  pptFiles: string[];
  processText: string;
}

export function createReviewService(client: ApiClient) {
  return {
    async getReview(eventId: string): Promise<Review> {
      return (await client.get(`/api/events/${eventId}/review`)) as Review;
    },
  };
}
