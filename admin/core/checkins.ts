import { AdminApiClient } from './api';

export interface Checkin {
  id: string;
  registrationId: string;
  day: number;
  content: string;
  images: string;
}

export function createCheckinAdminService(client: AdminApiClient) {
  return {
    async listEvent(eventId: string): Promise<Checkin[]> {
      return (await client.get(`/api/admin/events/${eventId}/checkins`)) as Checkin[];
    },
  };
}
