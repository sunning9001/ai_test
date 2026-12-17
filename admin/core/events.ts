import { AdminApiClient } from './api';
import { EventDTO, EventDomain, normalizeEvent } from './dto';

export function createEventAdminService(client: AdminApiClient) {
  return {
    async list(): Promise<EventDomain[]> {
      return ((await client.get('/api/events')) as EventDTO[]).map(normalizeEvent);
    },
    async get(id: string): Promise<EventDomain> {
      return normalizeEvent((await client.get(`/api/events/${id}`)) as EventDTO);
    },
    async create(data: Partial<EventDTO>): Promise<EventDomain> {
      return normalizeEvent((await client.post('/api/events', data)) as EventDTO);
    },
    async update(id: string, data: Partial<EventDTO>): Promise<EventDomain> {
      return normalizeEvent((await client.put(`/api/events/${id}`, data)) as EventDTO);
    },
  };
}
