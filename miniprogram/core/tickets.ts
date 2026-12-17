import { ApiClient } from './api';

export function createTicketService(client: ApiClient) {
  return {
    async scanIn(eventId: string, sceneToken: string) {
      return client.post(`/api/events/${eventId}/scan-in`, { sceneToken });
    },
  };
}
