function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function isValidDate(date: Date): boolean {
  return !Number.isNaN(date.getTime());
}

export function formatAdminDateTime(date: Date): string {
  if (!isValidDate(date)) return '—';
  return `${date.getMonth() + 1}月${date.getDate()}日 ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function formatAdminTime(iso: string): string {
  const date = new Date(iso);
  if (!isValidDate(date)) return '—';
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function fileNameFromUrl(url: string): string {
  if (!url) return '';
  const clean = url.split(/[?#]/)[0];
  return clean.split('/').pop() || '';
}
