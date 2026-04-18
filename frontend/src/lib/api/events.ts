import { backendDelete, backendGet, backendPatch, backendPost } from '@/lib/api/client';
import type { ActivityItem, TimelineEvent } from '@/types/api';

export type EventPayload = {
  title: string;
  event_date: string;
  event_time?: string | null;
  category?: string | null;
  description?: string | null;
  reminder_offsets: number[];
};

export function getEvents(params?: { fromDate?: string; toDate?: string }) {
  const search = new URLSearchParams();
  if (params?.fromDate) search.set('from_date', params.fromDate);
  if (params?.toDate) search.set('to_date', params.toDate);
  const query = search.toString();
  return backendGet<{ items: TimelineEvent[] }>(`/events${query ? `?${query}` : ''}`);
}

export function createEvent(payload: EventPayload) {
  return backendPost<TimelineEvent>('/events', payload);
}

export function updateEvent(eventId: string, payload: Partial<EventPayload>) {
  return backendPatch<TimelineEvent>(`/events/${eventId}`, payload);
}

export function deleteEvent(eventId: string) {
  return backendDelete(`/events/${eventId}`);
}

export function getTimelinePast() {
  return backendGet<{ events: TimelineEvent[]; activity: ActivityItem[] }>('/timeline/past');
}
