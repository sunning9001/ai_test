export type EventStatusKey = 'upcoming' | 'ongoing' | 'ended';
export type EventStatusTone = 'lemon' | 'mint' | 'neutral';

export interface EventStatus {
  key: EventStatusKey;
  label: string;
  tone: EventStatusTone;
}

export function getEventStatus(
  event: { checkinStart: Date; checkinEnd: Date },
  now: Date = new Date(),
): EventStatus {
  if (now < event.checkinStart) {
    return { key: 'upcoming', label: '即将开始', tone: 'lemon' };
  }
  if (now <= event.checkinEnd) {
    return { key: 'ongoing', label: '共读中', tone: 'mint' };
  }
  return { key: 'ended', label: '已结束', tone: 'neutral' };
}
