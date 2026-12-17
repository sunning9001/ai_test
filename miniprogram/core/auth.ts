import { config } from './config';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface TokenStore {
  get(): string | null;
  set(token: string): void;
  clear(): void;
  isLoggedIn(): boolean;
}

export function createTokenStore(storage: StorageLike): TokenStore {
  return {
    get: () => storage.getItem(config.tokenKey),
    set: (token) => storage.setItem(config.tokenKey, token),
    clear: () => storage.removeItem(config.tokenKey),
    isLoggedIn: () => !!storage.getItem(config.tokenKey),
  };
}

export function shouldRelogin(status: number): boolean {
  return status === 401;
}
