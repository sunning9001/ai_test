export interface EventDTO {
  id: string;
  title: string;
  description: string;
  location: string;
  checkinStart: string;
  checkinEnd: string;
  eventDate: string;
  checkinDays: number;
  requireText: boolean;
  requireImage: boolean;
  maxImages: number;
}

export interface EventDomain extends Omit<EventDTO, 'checkinStart' | 'checkinEnd' | 'eventDate'> {
  checkinStart: Date;
  checkinEnd: Date;
  eventDate: Date;
}

export function normalizeEvent(raw: EventDTO): EventDomain {
  return {
    ...raw,
    checkinStart: new Date(raw.checkinStart),
    checkinEnd: new Date(raw.checkinEnd),
    eventDate: new Date(raw.eventDate),
  };
}
