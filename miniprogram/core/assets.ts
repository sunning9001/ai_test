import { config } from './config';

export function resolveAssetUrl(path: string, baseUrl: string = config.baseUrl): string {
  if (!path) return '';
  if (/^(?:https?:)?\/\//i.test(path) || /^(?:data|blob|wxfile):/i.test(path)) return path;
  const base = baseUrl.replace(/\/+$/, '');
  const suffix = path.startsWith('/') ? path : `/${path}`;
  return `${base}${suffix}`;
}
