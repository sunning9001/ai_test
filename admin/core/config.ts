const g = globalThis as typeof globalThis & { process?: { env?: Record<string, string | undefined> } };

export const config = {
  apiBaseUrl:
    (typeof g.process !== 'undefined' && g.process.env?.API_BASE_URL) ||
    'http://localhost:3000',
  tokenKey: 'reading_club_admin_token',
};
