// Vite 在构建期通过 define 注入;非 Vite 环境(如 Jest)下该标识符不存在,用 typeof 保护。
declare const __API_BASE_URL__: string | undefined;

const g = globalThis as typeof globalThis & {
  process?: { env?: Record<string, string | undefined> };
};

function injectedBaseUrl(): string | undefined {
  return typeof __API_BASE_URL__ !== 'undefined' ? __API_BASE_URL__ : undefined;
}

export function resolveApiBaseUrl(): string {
  return (
    injectedBaseUrl() ||
    (typeof g.process !== 'undefined' && g.process.env?.API_BASE_URL) ||
    'http://localhost:3000'
  );
}

export const config = {
  apiBaseUrl: resolveApiBaseUrl(),
  tokenKey: 'reading_club_admin_token',
};
