import { ApiClient } from './api';

export interface EventRules {
  checkinStart: Date;
  checkinEnd: Date;
  checkinDays: number;
  requireText: boolean;
  requireImage: boolean;
  maxImages: number;
}

export interface Event extends EventRules {
  id: string;
  title: string;
  description: string;
  location: string;
  eventDate: Date;
}

type EventRaw = Omit<Event, 'checkinStart' | 'checkinEnd' | 'eventDate'> & {
  checkinStart: string;
  checkinEnd: string;
  eventDate: string;
};

export function normalizeEvent(raw: EventRaw): Event {
  return {
    ...raw,
    checkinStart: new Date(raw.checkinStart),
    checkinEnd: new Date(raw.checkinEnd),
    eventDate: new Date(raw.eventDate),
  };
}

export function createEventService(client: ApiClient) {
  return {
    async listEvents(): Promise<Event[]> {
      const raws = (await client.get('/api/events')) as EventRaw[];
      return raws.map(normalizeEvent);
    },
    async getEvent(id: string): Promise<Event> {
      const raw = (await client.get(`/api/events/${id}`)) as EventRaw;
      return normalizeEvent(raw);
    },
  };
}
