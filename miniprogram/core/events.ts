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

export function createEventService(client: ApiClient) {
  return {
    async listEvents(): Promise<Event[]> {
      return (await client.get('/api/events')) as Event[];
    },
    async getEvent(id: string): Promise<Event> {
      return (await client.get(`/api/events/${id}`)) as Event;
    },
  };
}
