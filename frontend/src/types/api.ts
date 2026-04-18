export type SubscriptionStatus = 'active' | 'expiring_soon' | 'expired';

export type SubscriptionItem = {
  id: string;
  name: string;
  currency: string;
  amount: number;
  start_date: string;
  cycle_value: number;
  cycle_type: 'day' | 'month' | 'year';
  payment_method: string | null;
  description: string | null;
  reminder_offsets: number[];
  next_renew_date: string | null;
  status?: SubscriptionStatus;
};

export type TimelineEvent = {
  id: string;
  title: string;
  event_date: string;
  event_time: string | null;
  category: string | null;
  description: string | null;
  reminder_offsets: number[];
  is_subscription_event: boolean;
  subscription_id: string | null;
};

export type ActivityItem = {
  id: string;
  action_type: string;
  entity_type: string;
  entity_id: string | null;
  description: string;
  created_at: string;
};

export type DashboardSummary = {
  quickStats: {
    subscriptionsActive: number;
    upcomingEvents: number;
  };
  financialOverview: {
    defaultCurrency: string;
    monthlyTotal: number;
    totalsByCurrency: Record<string, number>;
    nextExpiring: SubscriptionItem | null;
  };
  recentActivity: ActivityItem[];
};

export type CurrencyRateItem = {
  symbol: string;
  rate: number;
  changePct: number;
  sparkline: number[];
};

export type CurrencyRatesResponse = {
  base: string;
  updatedAt: string;
  items: CurrencyRateItem[];
};

export type ServerStatus = {
  status: string;
  environment: string;
  region: string;
};
