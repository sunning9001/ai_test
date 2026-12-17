import { ApiClient } from './api';
import { EventRules } from './events';

export function dayFromPickerIndex(index: number, days: number[]): number {
  return days[index];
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
