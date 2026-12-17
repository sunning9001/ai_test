import { AdminApiClient } from './api';

export interface ReviewData {
  photos: string[];
  pptFiles: string[];
  processText: string;
}

export function createReviewAdminService<TFile>(
  client: AdminApiClient,
  uploadFn: (file: TFile) => Promise<string>,
) {
  return {
    async getReview(eventId: string): Promise<ReviewData> {
      return (await client.get(`/api/events/${eventId}/review`)) as ReviewData;
    },
    async saveReview(eventId: string, data: ReviewData) {
      return client.put(`/api/events/${eventId}/review`, data);
    },
    async uploadFile(file: TFile): Promise<string> {
      return uploadFn(file);
    },
  };
}
