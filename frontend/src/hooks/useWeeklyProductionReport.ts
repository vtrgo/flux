import { useState, useEffect, useCallback } from 'react';
import { fetchApi } from '../lib/api';
import { useSSE } from '../components/SSEProvider';
import { WeeklyProductionReportSummary } from '../types';

export function useWeeklyProductionReport(scope: 'active' | 'all' = 'active', weekStart?: string) {
  const [report, setReport] = useState<WeeklyProductionReportSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params: Record<string, string> = { scope };
      if (weekStart) {
        params.week_start = weekStart;
      }
      const data = await fetchApi<WeeklyProductionReportSummary>('reports/production/weekly-summary', { params });
      setReport(data);
    } catch (err: unknown) {
      console.error("Failed to fetch weekly production report:", err);
      setError(err instanceof Error ? err.message : "Failed to load production report");
    } finally {
      setLoading(false);
    }
  }, [scope, weekStart]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  // Real-time refresh when production data updates on the floor
  useSSE('sales_order_updated', () => fetchReport());
  useSSE('sales_order_created', () => fetchReport());
  useSSE('sales_order_deleted', () => fetchReport());
  useSSE('machine_updated', () => fetchReport());

  return { report, loading, error, refetch: fetchReport };
}
