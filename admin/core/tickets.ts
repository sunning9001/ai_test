import { AdminApiClient } from './api';

export function isSceneExpired(expiresAt: string, nowMs: number): boolean {
  const expires = Date.parse(expiresAt);
  if (Number.isNaN(expires)) return true;
  return nowMs >= expires;
}

export function createTicketAdminService(client: AdminApiClient) {
  return {
    async verify(token: string): Promise<{ status: string }> {
      return (await client.post('/api/tickets/verify', { token })) as { status: string };
    },
    async sceneCode(eventId: string, minutes = 15): Promise<{ sceneToken: string; expiresAt: string }> {
      return (await client.post(`/api/events/${eventId}/scene-code`, { minutes })) as {
        sceneToken: string;
        expiresAt: string;
      };
    },
  };
}
