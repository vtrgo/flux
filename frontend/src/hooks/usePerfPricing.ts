"use client";

import { useState, useEffect, useCallback } from "react";
import { fetchApi } from "../lib/api";
import { useSSE } from "../components/SSEProvider";
import { PerfPricingMatrix, PerfPricingRow } from "../types";

export function usePerfPricing() {
  const [matrix, setMatrix] = useState<PerfPricingMatrix>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPricing = useCallback(async () => {
    try {
      const res = await fetchApi<PerfPricingMatrix>("sales/performance/pricing");
      setMatrix(res || {});
      setError(null);
    } catch (err) {
      console.error("Failed to load Performance pricing matrix:", err);
      setError("Failed to load pricing matrix.");
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchPricing().finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [fetchPricing]);

  useSSE("perf_pricing_updated", fetchPricing);

  const saveTable = useCallback(
    async (tableName: string, rows: PerfPricingRow[]) => {
      await fetchApi(`sales/performance/pricing/${tableName}`, {
        method: "PUT",
        body: JSON.stringify({ rows }),
      });
      await fetchPricing();
    },
    [fetchPricing]
  );

  return {
    matrix,
    loading,
    error,
    fetchPricing,
    saveTable,
  };
}
