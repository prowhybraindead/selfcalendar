export const queryKeys = {
  dashboard: {
    summary: ['dashboard', 'summary'] as const,
    currencyRates: ['dashboard', 'currency-rates'] as const,
  },
  server: {
    status: ['server', 'status'] as const,
  },
  subscriptions: {
    all: ['subscriptions'] as const,
    list: (status: 'all' | 'active' | 'expiring_soon' | 'expired') => ['subscriptions', status] as const,
  },
  events: {
    all: ['events'] as const,
    list: (fromDate?: string, toDate?: string) => ['events', fromDate ?? 'none', toDate ?? 'none'] as const,
  },
  timeline: {
    past: ['timeline', 'past'] as const,
  },
};
