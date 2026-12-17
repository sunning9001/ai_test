import { AdminApiClient } from './api';

export interface Registration {
  id: string;
  eventId: string;
  userId: string;
  name: string;
  phone: string;
  checkedIn: boolean;
  checkedInAt?: string | null;
}

export function createRegistrationAdminService(client: AdminApiClient) {
  return {
    async list(eventId: string): Promise<Registration[]> {
      return (await client.get(`/api/events/${eventId}/registrations`)) as Registration[];
    },
  };
}
