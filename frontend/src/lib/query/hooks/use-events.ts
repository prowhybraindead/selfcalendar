'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { createEvent, deleteEvent, getEvents, getTimelinePast, type EventPayload, updateEvent } from '@/lib/api/events';
import { queryKeys } from '@/lib/query/keys';
import { showErrorToast, showSuccessToast } from '@/lib/ui/toast';
import type { TimelineEvent } from '@/types/api';

type EventsListResponse = { items: TimelineEvent[] };

function isInRange(eventDateIso: string, fromDate?: string, toDate?: string): boolean {
  const eventTime = new Date(eventDateIso).getTime();
  if (Number.isNaN(eventTime)) {
    return false;
  }

  if (fromDate && eventTime < new Date(fromDate).getTime()) {
    return false;
  }

  if (toDate && eventTime > new Date(toDate).getTime()) {
    return false;
  }

  return true;
}

export function useEvents(params?: { fromDate?: string; toDate?: string }) {
  return useQuery({
    queryKey: queryKeys.events.list(params?.fromDate, params?.toDate),
    queryFn: () => getEvents(params),
    staleTime: 2 * 60 * 1000,
    gcTime: 20 * 60 * 1000,
  });
}

export function useTimelinePast() {
  return useQuery({
    queryKey: queryKeys.timeline.past,
    queryFn: getTimelinePast,
    staleTime: 2 * 60 * 1000,
    gcTime: 20 * 60 * 1000,
  });
}

export function useCreateEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: EventPayload) => createEvent(payload),
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.events.all });

      const previousEvents = queryClient.getQueriesData<EventsListResponse>({
        queryKey: queryKeys.events.all,
      });
      const previousPast = queryClient.getQueryData<{ events: TimelineEvent[]; activity: unknown[] }>(
        queryKeys.timeline.past,
      );

      const optimisticEvent: TimelineEvent = {
        id: `temp-evt-${Date.now()}`,
        title: payload.title,
        event_date: payload.event_date,
        event_time: payload.event_time ?? null,
        category: payload.category ?? null,
        description: payload.description ?? null,
        reminder_offsets: payload.reminder_offsets,
        is_subscription_event: false,
        subscription_id: null,
      };

      previousEvents.forEach(([key, current]) => {
        if (!current?.items) {
          return;
        }

        const fromDate = key[1] === 'none' ? undefined : String(key[1]);
        const toDate = key[2] === 'none' ? undefined : String(key[2]);
        const shouldAppear = isInRange(optimisticEvent.event_date, fromDate, toDate);
        queryClient.setQueryData<EventsListResponse>(key, {
          items: shouldAppear ? [...current.items, optimisticEvent] : current.items,
        });
      });

      return { previousEvents, previousPast };
    },
    onError: (error, _, context) => {
      context?.previousEvents.forEach(([key, data]) => {
        queryClient.setQueryData(key, data);
      });
      if (context?.previousPast) {
        queryClient.setQueryData(queryKeys.timeline.past, context.previousPast);
      }
      showErrorToast(error, 'Create event failed', 'Tao su kien that bai');
    },
    onSuccess: () => {
      showSuccessToast('Event created', 'Da tao su kien');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.timeline.past });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary });
    },
  });
}

export function useUpdateEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<EventPayload> }) => updateEvent(id, payload),
    onMutate: async ({ id, payload }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.events.all });
      const previousEvents = queryClient.getQueriesData<EventsListResponse>({
        queryKey: queryKeys.events.all,
      });
      const previousPast = queryClient.getQueryData<{ events: TimelineEvent[]; activity: unknown[] }>(
        queryKeys.timeline.past,
      );

      previousEvents.forEach(([key, current]) => {
        if (!current?.items) {
          return;
        }

        queryClient.setQueryData<EventsListResponse>(key, {
          items: current.items.map((item) => (item.id === id ? { ...item, ...payload } : item)),
        });
      });

      if (previousPast?.events) {
        queryClient.setQueryData(queryKeys.timeline.past, {
          ...previousPast,
          events: previousPast.events.map((item) => (item.id === id ? { ...item, ...payload } : item)),
        });
      }

      return { previousEvents, previousPast };
    },
    onError: (error, _, context) => {
      context?.previousEvents.forEach(([key, data]) => {
        queryClient.setQueryData(key, data);
      });
      if (context?.previousPast) {
        queryClient.setQueryData(queryKeys.timeline.past, context.previousPast);
      }
      showErrorToast(error, 'Update event failed', 'Cap nhat su kien that bai');
    },
    onSuccess: () => {
      showSuccessToast('Event updated', 'Da cap nhat su kien');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.timeline.past });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary });
    },
  });
}

export function useDeleteEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteEvent(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.events.all });
      const previousEvents = queryClient.getQueriesData<EventsListResponse>({
        queryKey: queryKeys.events.all,
      });
      const previousPast = queryClient.getQueryData<{ events: TimelineEvent[]; activity: unknown[] }>(
        queryKeys.timeline.past,
      );

      previousEvents.forEach(([key, current]) => {
        if (!current?.items) {
          return;
        }

        queryClient.setQueryData<EventsListResponse>(key, {
          items: current.items.filter((item) => item.id !== id),
        });
      });

      if (previousPast?.events) {
        queryClient.setQueryData(queryKeys.timeline.past, {
          ...previousPast,
          events: previousPast.events.filter((item) => item.id !== id),
        });
      }

      return { previousEvents, previousPast };
    },
    onError: (error, _, context) => {
      context?.previousEvents.forEach(([key, data]) => {
        queryClient.setQueryData(key, data);
      });
      if (context?.previousPast) {
        queryClient.setQueryData(queryKeys.timeline.past, context.previousPast);
      }
      showErrorToast(error, 'Delete event failed', 'Xoa su kien that bai');
    },
    onSuccess: () => {
      showSuccessToast('Event deleted', 'Da xoa su kien');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.timeline.past });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary });
    },
  });
}
