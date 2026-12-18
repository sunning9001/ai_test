import { AdminApiClient } from './api';

export interface Checkin {
  id: string;
  registrationId: string;
  day: number;
  content: string;
  images: string;
}

export function parseCheckinImages(raw: string | null | undefined): string[] {
  if (typeof raw !== 'string' || raw.trim() === '') return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string' && item.trim() !== '');
  } catch {
    return [];
  }
}

export function createCheckinAdminService(client: AdminApiClient) {
  return {
    async listEvent(eventId: string): Promise<Checkin[]> {
      return (await client.get(`/api/admin/events/${eventId}/checkins`)) as Checkin[];
    },
  };
}
