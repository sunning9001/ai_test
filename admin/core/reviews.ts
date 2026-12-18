import { AdminApiClient } from './api';

export interface ReviewData {
  photos: string[];
  pptFiles: string[];
  processText: string;
}

export interface ReviewSaveState {
  eventId: string;
  saving: boolean;
  uploading: boolean;
  loadFailed: boolean;
}

export function isReviewSaveDisabled(state: ReviewSaveState): boolean {
  return state.saving || state.uploading || !state.eventId.trim() || state.loadFailed;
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
