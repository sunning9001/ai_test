import { ApiClient } from './api';
import { EventRules } from './events';
import { resolveAssetUrl } from './assets';
import { config } from './config';

export function dayFromPickerIndex(index: number, days: number[]): number {
  return days[index];
}

export interface FeedItem {
  id?: string;
  day: number;
  content: string;
  images: string[];
}

export interface DayCell {
  day: number;
  checked: boolean;
  selected: boolean;
  selectable: boolean;
}

export interface CheckinPageData {
  state: 'logged_out' | 'not_registered' | 'ok';
  registrationId?: string;
  checkedDays: number[];
  feed: FeedItem[];
}

function parseImages(raw: unknown, baseUrl: string): string[] {
  if (typeof raw !== 'string' || raw.trim() === '') return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((u): u is string => typeof u === 'string' && u.trim() !== '')
      .map((u) => resolveAssetUrl(u, baseUrl));
  } catch {
    return [];
  }
}

export function parseFeed(raw: unknown, baseUrl: string = config.baseUrl): FeedItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
    .map((item) => {
      const result: FeedItem = {
        day: Number(item.day) || 0,
        content: typeof item.content === 'string' ? item.content : '',
        images: parseImages(item.images, baseUrl),
      };
      if (typeof item.id === 'string') result.id = item.id;
      return result;
    });
}

export async function loadCheckinPageData(
  client: ApiClient,
  eventId: string,
  loggedIn: boolean,
): Promise<CheckinPageData> {
  if (!loggedIn) return { state: 'logged_out', checkedDays: [], feed: [] };
  const registrations = (await client.get('/api/me/registrations')) as Array<{ id: string; eventId: string }>;
  const registration = Array.isArray(registrations)
    ? registrations.find((r) => r && r.eventId === eventId)
    : undefined;
  if (!registration) return { state: 'not_registered', checkedDays: [], feed: [] };
  const myCheckins = (await client.get(`/api/registrations/${registration.id}/checkins`)) as Array<{ day: number }>;
  const checkedDays = Array.isArray(myCheckins)
    ? myCheckins.map((c) => Number(c.day)).filter((d) => Number.isFinite(d))
    : [];
  const rawFeed = await client.get(`/api/events/${eventId}/checkins`);
  return {
    state: 'ok',
    registrationId: registration.id,
    checkedDays,
    feed: parseFeed(rawFeed),
  };
}

export function buildDayCells(
  totalDays: number,
  checkedDays: number[],
  selectedDay: number,
  canSubmit: boolean,
): DayCell[] {
  const checked = new Set(checkedDays);
  const cells: DayCell[] = [];
  for (let day = 1; day <= totalDays; day++) {
    cells.push({
      day,
      checked: checked.has(day),
      selected: day === selectedDay,
      selectable: canSubmit,
    });
  }
  return cells;
}

export function initialDay(totalDays: number, checkedDays: number[]): number {
  const checked = new Set(checkedDays);
  for (let day = 1; day <= totalDays; day++) {
    if (!checked.has(day)) return day;
  }
  return 1;
}

export function remainingImageSlots(maxImages: number, currentCount: number): number {
  return Math.max(0, maxImages - currentCount);
}

export function createCheckinService(client: ApiClient) {
  return {
    canSubmit(event: EventRules, now: Date): boolean {
      return now >= event.checkinStart && now <= event.checkinEnd;
    },
    validateCheckin(
      event: EventRules,
      _day: number,
      content: string,
      images: string[],
    ): string | null {
      if (images.length > event.maxImages) return '图片数量超过上限';
      if (event.requireText && content.trim() === '') return '请填写读后感文字';
      if (event.requireImage && images.length === 0) return '请上传至少一张图片';
      return null;
    },
    async submitCheckin(registrationId: string, day: number, content: string, images: string[]) {
      return client.post(`/api/registrations/${registrationId}/checkins`, { day, content, images });
    },
    async listMyCheckins(registrationId: string) {
      return client.get(`/api/registrations/${registrationId}/checkins`);
    },
    async listEventCheckins(eventId: string) {
      return client.get(`/api/events/${eventId}/checkins`);
    },
  };
}
