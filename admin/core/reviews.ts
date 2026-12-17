import { AdminApiClient } from './api';

export type UploadFn = (filePath: string) => Promise<{ urls: string[] }>;

export function createReviewAdminService(client: AdminApiClient, uploadFn: UploadFn) {
  return {
    async saveReview(eventId: string, data: { photos: string[]; pptFiles: string[]; processText: string }) {
      return client.put(`/api/events/${eventId}/review`, data);
    },
    async uploadFile(filePath: string): Promise<string> {
      const res = await uploadFn(filePath);
      return res.urls[0];
    },
  };
}
