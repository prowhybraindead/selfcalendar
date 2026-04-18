'use client';

import { useQuery } from '@tanstack/react-query';
import { getCurrencyRates, getDashboardSummary, getServerStatusWithLatency } from '@/lib/api/dashboard';
import { queryKeys } from '@/lib/query/keys';

export function useDashboardSummary() {
  return useQuery({
    queryKey: queryKeys.dashboard.summary,
    queryFn: getDashboardSummary,
    staleTime: 8 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });
}

export function useCurrencyRates(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.dashboard.currencyRates,
    queryFn: getCurrencyRates,
    enabled,
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  });
}

export function useServerStatus() {
  return useQuery({
    queryKey: queryKeys.server.status,
    queryFn: getServerStatusWithLatency,
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}
