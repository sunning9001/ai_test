const globalWithEnv = globalThis as typeof globalThis & {
  process?: { env?: Record<string, string | undefined> };
};

export const config = {
  baseUrl:
    (typeof globalWithEnv.process !== 'undefined' &&
      globalWithEnv.process.env?.API_BASE_URL) ||
    'http://localhost:3000',
  tokenKey: 'reading_club_token',
};
