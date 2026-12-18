function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatMonthDay(date: Date): string {
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

export function formatDateTime(date: Date): string {
  return `${formatMonthDay(date)} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function formatTimeRange(start: Date, end: Date): string {
  return `${formatMonthDay(start)} – ${formatMonthDay(end)}`;
}

export function formatDateBlock(date: Date): { top: string; bottom: string; full: string } {
  return {
    top: `${date.getMonth() + 1}月`,
    bottom: pad2(date.getDate()),
    full: formatMonthDay(date),
  };
}

export function fileNameFromUrl(url: string): string {
  if (!url) return '';
  const clean = url.split(/[?#]/)[0];
  return clean.split('/').pop() || '';
}
