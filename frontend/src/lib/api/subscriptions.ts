import { backendDelete, backendGet, backendPatch, backendPost } from '@/lib/api/client';
import type { SubscriptionItem } from '@/types/api';

export type SubscriptionPayload = {
  name: string;
  currency: string;
  amount: number;
  start_date: string;
  cycle_value: number;
  cycle_type: 'day' | 'month' | 'year';
  payment_method?: string | null;
  description?: string | null;
  reminder_offsets: number[];
};

export function getSubscriptions(status: 'all' | 'active' | 'expiring_soon' | 'expired' = 'all') {
  return backendGet<{ items: SubscriptionItem[] }>(`/subscriptions?status=${status}`);
}

export function createSubscription(payload: SubscriptionPayload) {
  return backendPost<SubscriptionItem>('/subscriptions', payload);
}

export function updateSubscription(subscriptionId: string, payload: Partial<SubscriptionPayload>) {
  return backendPatch<SubscriptionItem>(`/subscriptions/${subscriptionId}`, payload);
}

export function deleteSubscription(subscriptionId: string) {
  return backendDelete(`/subscriptions/${subscriptionId}`);
}
