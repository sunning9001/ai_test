import { AdminApiClient } from './api';
import { EventDTO, EventDomain, normalizeEvent } from './dto';

export interface EventWindowInput {
  checkinStart: Date;
  checkinEnd: Date;
  eventDate: Date;
  checkinDays: number;
}

export function validateEventWindow(input: EventWindowInput): string | null {
  const { checkinStart, checkinEnd, eventDate, checkinDays } = input;
  if (
    Number.isNaN(checkinStart.getTime()) ||
    Number.isNaN(checkinEnd.getTime()) ||
    Number.isNaN(eventDate.getTime()) ||
    !Number.isFinite(checkinDays) ||
    checkinDays <= 0
  ) {
    return 'VALIDATION';
  }
  const spanDays = Math.round((checkinEnd.getTime() - checkinStart.getTime()) / (24 * 3600 * 1000));
  if (checkinEnd <= checkinStart || spanDays !== checkinDays) {
    return 'INVALID_CHECKIN_WINDOW';
  }
  return null;
}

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
