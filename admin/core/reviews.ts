import { AdminApiClient } from './api';

export function createReviewAdminService<TFile>(
  client: AdminApiClient,
  uploadFn: (file: TFile) => Promise<string>,
) {
  return {
    async saveReview(eventId: string, data: { photos: string[]; pptFiles: string[]; processText: string }) {
      return client.put(`/api/events/${eventId}/review`, data);
    },
    async uploadFile(file: TFile): Promise<string> {
      return uploadFn(file);
    },
  };
}
