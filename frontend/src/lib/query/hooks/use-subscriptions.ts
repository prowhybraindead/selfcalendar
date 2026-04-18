'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createSubscription,
  deleteSubscription,
  getSubscriptions,
  type SubscriptionPayload,
  updateSubscription,
} from '@/lib/api/subscriptions';
import { queryKeys } from '@/lib/query/keys';
import { showErrorToast, showSuccessToast } from '@/lib/ui/toast';
import type { SubscriptionItem } from '@/types/api';

type SubscriptionsListResponse = { items: SubscriptionItem[] };

function statusForRenewDate(nextRenewDate: string | null): SubscriptionItem['status'] {
  if (!nextRenewDate) {
    return 'active';
  }

  const renewMs = new Date(nextRenewDate).getTime();
  const nowMs = Date.now();
  if (Number.isNaN(renewMs) || renewMs < nowMs) {
    return 'expired';
  }

  const days = (renewMs - nowMs) / (1000 * 60 * 60 * 24);
  return days <= 3 ? 'expiring_soon' : 'active';
}

function optimisticSubscriptionFromPayload(payload: SubscriptionPayload): SubscriptionItem {
  const nextRenewDate = new Date(payload.start_date).toISOString();
  return {
    id: `temp-sub-${Date.now()}`,
    name: payload.name,
    currency: payload.currency,
    amount: payload.amount,
    start_date: payload.start_date,
    cycle_value: payload.cycle_value,
    cycle_type: payload.cycle_type,
    payment_method: payload.payment_method ?? null,
    description: payload.description ?? null,
    reminder_offsets: payload.reminder_offsets,
    next_renew_date: nextRenewDate,
    status: statusForRenewDate(nextRenewDate),
  };
}

export function useSubscriptions(status: 'all' | 'active' | 'expiring_soon' | 'expired') {
  return useQuery({
    queryKey: queryKeys.subscriptions.list(status),
    queryFn: () => getSubscriptions(status),
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });
}

export function useCreateSubscription() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SubscriptionPayload) => createSubscription(payload),
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.subscriptions.all });
      const previousLists = queryClient.getQueriesData<SubscriptionsListResponse>({
        queryKey: queryKeys.subscriptions.all,
      });

      const optimistic = optimisticSubscriptionFromPayload(payload);
      previousLists.forEach(([key, current]) => {
        if (!current?.items) {
          return;
        }

        const status = key[1] as 'all' | 'active' | 'expiring_soon' | 'expired' | undefined;
        const shouldAppear = !status || status === 'all' || status === optimistic.status;
        queryClient.setQueryData<SubscriptionsListResponse>(key, {
          items: shouldAppear ? [optimistic, ...current.items] : current.items,
        });
      });

      return { previousLists };
    },
    onError: (error, _, context) => {
      context?.previousLists.forEach(([key, data]) => {
        queryClient.setQueryData(key, data);
      });
      showErrorToast(error, 'Create subscription failed', 'Tao subscription that bai');
    },
    onSuccess: () => {
      showSuccessToast('Subscription created', 'Da tao subscription');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.subscriptions.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary });
      queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.timeline.past });
    },
  });
}

export function useUpdateSubscription() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<SubscriptionPayload> }) =>
      updateSubscription(id, payload),
    onMutate: async ({ id, payload }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.subscriptions.all });
      const previousLists = queryClient.getQueriesData<SubscriptionsListResponse>({
        queryKey: queryKeys.subscriptions.all,
      });

      previousLists.forEach(([key, current]) => {
        if (!current?.items) {
          return;
        }

        const patched = current.items.map((item) => {
          if (item.id !== id) {
            return item;
          }
          const merged = {
            ...item,
            ...payload,
            status: statusForRenewDate(payload.start_date ? new Date(payload.start_date).toISOString() : item.next_renew_date),
          } as SubscriptionItem;
          return merged;
        });

        queryClient.setQueryData<SubscriptionsListResponse>(key, { items: patched });
      });

      return { previousLists };
    },
    onError: (error, _, context) => {
      context?.previousLists.forEach(([key, data]) => {
        queryClient.setQueryData(key, data);
      });
      showErrorToast(error, 'Update subscription failed', 'Cap nhat subscription that bai');
    },
    onSuccess: () => {
      showSuccessToast('Subscription updated', 'Da cap nhat subscription');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.subscriptions.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary });
      queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.timeline.past });
    },
  });
}

export function useDeleteSubscription() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (subscriptionId: string) => deleteSubscription(subscriptionId),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.subscriptions.all });
      const previousLists = queryClient.getQueriesData<SubscriptionsListResponse>({
        queryKey: queryKeys.subscriptions.all,
      });

      previousLists.forEach(([key, current]) => {
        if (!current?.items) {
          return;
        }

        queryClient.setQueryData<SubscriptionsListResponse>(key, {
          items: current.items.filter((item) => item.id !== id),
        });
      });

      return { previousLists };
    },
    onError: (error, _, context) => {
      context?.previousLists.forEach(([key, data]) => {
        queryClient.setQueryData(key, data);
      });
      showErrorToast(error, 'Delete subscription failed', 'Xoa subscription that bai');
    },
    onSuccess: () => {
      showSuccessToast('Subscription deleted', 'Da xoa subscription');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.subscriptions.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary });
      queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.timeline.past });
    },
  });
}
