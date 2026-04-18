import { backendGet } from '@/lib/api/client';
import type { CurrencyRatesResponse, DashboardSummary, ServerStatus } from '@/types/api';

export async function getDashboardSummary() {
  return backendGet<DashboardSummary>('/dashboard/summary');
}

export async function getCurrencyRates() {
  return backendGet<CurrencyRatesResponse>('/currency/rates');
}

export async function getServerStatusWithLatency(): Promise<ServerStatus & { latencyMs: number }> {
  const start = performance.now();
  const status = await backendGet<ServerStatus>('/server/status');
  const latencyMs = Math.round(performance.now() - start);
  return { ...status, latencyMs };
}
