"use client";

import { useState, useEffect, useCallback } from "react";
import { fetchApi } from "../lib/api";
import { useSSE } from "../components/SSEProvider";
import {
  PerformanceQuoteBreakdown,
  PerformanceQuoteConfig,
  QuoteDocumentFields,
  SavedPerfQuote,
} from "../types";

export interface SavePerfQuoteSystemPayload {
  system_name: string;
  quantity: number;
  config: PerformanceQuoteConfig;
}

export interface SavePerfQuotePayload {
  customer_name: string;
  project_name: string;
  contact_name: string;
  status: string;
  notes: string;
  config: PerformanceQuoteConfig;
  systems?: SavePerfQuoteSystemPayload[];
  document_fields?: QuoteDocumentFields;
}

export interface PerfQuoteFilters {
  status?: string;
  q?: string;
}

export function usePerfQuotes(filters?: PerfQuoteFilters) {
  const [quotes, setQuotes] = useState<SavedPerfQuote[]>([]);
  const [loading, setLoading] = useState(true);

  const statusFilter = filters?.status || "";
  const searchFilter = filters?.q || "";

  const fetchQuotes = useCallback(async () => {
    try {
      const params: Record<string, string> = {};
      if (statusFilter && statusFilter !== "all") params.status = statusFilter;
      if (searchFilter.trim()) params.q = searchFilter.trim();

      const res = await fetchApi<SavedPerfQuote[]>("sales/performance/quotes", {
        params,
      });
      setQuotes(res || []);
    } catch (err) {
      console.error("Failed to fetch Performance quotes:", err);
    }
  }, [statusFilter, searchFilter]);

  useEffect(() => {
    let active = true;
    fetchQuotes().finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [fetchQuotes]);

  useSSE("perf_quote_created", fetchQuotes);
  useSSE("perf_quote_updated", fetchQuotes);
  useSSE("perf_quote_deleted", fetchQuotes);

  const calculateQuote = useCallback(
    async (config: PerformanceQuoteConfig): Promise<PerformanceQuoteBreakdown> => {
      return fetchApi<PerformanceQuoteBreakdown>("sales/performance/quotes/calculate", {
        method: "POST",
        body: JSON.stringify(config),
      });
    },
    []
  );

  const createQuote = useCallback(
    async (payload: SavePerfQuotePayload): Promise<SavedPerfQuote> => {
      const created = await fetchApi<SavedPerfQuote>("sales/performance/quotes", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      await fetchQuotes();
      return created;
    },
    [fetchQuotes]
  );

  const updateQuote = useCallback(
    async (id: string, payload: SavePerfQuotePayload): Promise<void> => {
      await fetchApi(`sales/performance/quotes/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      await fetchQuotes();
    },
    [fetchQuotes]
  );

  const deleteQuote = useCallback(
    async (id: string): Promise<void> => {
      await fetchApi(`sales/performance/quotes/${id}`, {
        method: "DELETE",
      });
      await fetchQuotes();
    },
    [fetchQuotes]
  );

  return {
    quotes,
    loading,
    fetchQuotes,
    calculateQuote,
    createQuote,
    updateQuote,
    deleteQuote,
  };
}

export function usePerfQuote(id: string | null) {
  const [quote, setQuote] = useState<SavedPerfQuote | null>(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState<string | null>(null);

  const fetchQuote = useCallback(async () => {
    if (!id) {
      setQuote(null);
      setLoading(false);
      return;
    }
    try {
      const res = await fetchApi<SavedPerfQuote>(`sales/performance/quotes/${id}`);
      setQuote(res);
      setError(null);
    } catch (err) {
      console.error("Failed to fetch quote:", err);
      setError("Quote not found or failed to load.");
      setQuote(null);
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    setLoading(Boolean(id));
    fetchQuote().finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [id, fetchQuote]);

  useSSE("perf_quote_updated", fetchQuote);

  return { quote, loading, error, fetchQuote };
}
