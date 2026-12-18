import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import React from "react";
import { QuoteCalculator, DEFAULT_QUOTE_CONFIG } from "./QuoteCalculator";
import { PerfPricingMatrix, SavedPerfQuote } from "../../types";

const sampleMatrix: PerfPricingMatrix = {
  perf_bowl_base_pricing: [
    { bowl_size: '24"', base_price: 2700 },
    { bowl_size: '12"', base_price: 1150 },
  ],
  perf_track_vibratory: [],
  perf_track_gravity: [],
  perf_multiple_hardening: [],
  perf_center_drives: [],
  perf_center_drive_options: [],
  perf_hopper_pricing: [],
  perf_hoppmann_prefeeders: [],
  perf_vertical_elevators: [],
  perf_spring_separators: [],
  perf_controllers: [],
};

const sampleBreakdown = {
  line_items: [{ category: "Basic Bowl & Mounts", hours: 15, material_cost: 2700, total_cost: 4425 }],
  total_hours: 15,
  total_system_cost: 4425,
  quote_price: 5979.73,
  shop_hourly_rate: 115,
  margin_divisor: 0.74,
};

const twoSystemQuote: SavedPerfQuote = {
  id: "q-multi",
  quote_number: "PF-2026-0050",
  business_unit: "Performance Feeders",
  customer_name: "MultiPack Corp",
  project_name: "Dual Line",
  contact_name: "Bob",
  status: "draft",
  config: DEFAULT_QUOTE_CONFIG,
  breakdown: sampleBreakdown,
  systems: [
    {
      id: "s-1",
      sort_order: 1,
      system_name: '24" Primary Bowl',
      quantity: 1,
      config: DEFAULT_QUOTE_CONFIG,
      breakdown: sampleBreakdown,
      unit_system_cost: 4425,
      unit_quote_price: 5979.73,
      line_total_price: 5979.73,
    },
    {
      id: "s-2",
      sort_order: 2,
      system_name: '12" Secondary Bowl',
      quantity: 2,
      config: { ...DEFAULT_QUOTE_CONFIG, bowl_size: '12"' },
      breakdown: sampleBreakdown,
      unit_system_cost: 2000,
      unit_quote_price: 2702.7,
      line_total_price: 5405.4,
    },
  ],
  total_system_cost: 8425,
  quote_price: 11385.13,
  notes: "",
  created_at: "2026-12-16T00:00:00Z",
  updated_at: "2026-12-16T00:00:00Z",
};

describe("QuoteCalculator active system retention", () => {
  const onCalculate = vi.fn();
  const onSaveNew = vi.fn();
  const onUpdateExisting = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    onCalculate.mockResolvedValue(sampleBreakdown);
    onUpdateExisting.mockResolvedValue(undefined);
  });

  it("keeps System #2 active after Update Saved Quote refreshes editingQuote", async () => {
    const { rerender } = render(
      <QuoteCalculator
        matrix={sampleMatrix}
        editingQuote={twoSystemQuote}
        onCalculate={onCalculate}
        onSaveNew={onSaveNew}
        onUpdateExisting={onUpdateExisting}
        onClearEditing={vi.fn()}
        onPrintBreakdown={vi.fn()}
        onOpenQuotationStudio={vi.fn()}
      />
    );

    expect(screen.getByText(/ACTIVE: SYSTEM #1/i)).toBeInTheDocument();

    // Wait for debounced calculation so Systems in This Quote renders
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^Edit$/i })).toBeInTheDocument();
    });

    // Switch to System #2
    fireEvent.click(screen.getByRole("button", { name: /^Edit$/i }));
    expect(screen.getByText(/ACTIVE: SYSTEM #2 — 12" Secondary Bowl/i)).toBeInTheDocument();
    expect(screen.getByText(/← Active/)).toBeInTheDocument();

    // Click Update Saved Quote
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Update Saved Quote/i }));
    });
    await waitFor(() => {
      expect(onUpdateExisting).toHaveBeenCalledTimes(1);
    });

    // Simulate SSE refetch returning a new editingQuote object with the same id
    rerender(
      <QuoteCalculator
        matrix={sampleMatrix}
        editingQuote={{ ...twoSystemQuote, updated_at: "2026-12-16T01:00:00Z" }}
        onCalculate={onCalculate}
        onSaveNew={onSaveNew}
        onUpdateExisting={onUpdateExisting}
        onClearEditing={vi.fn()}
        onPrintBreakdown={vi.fn()}
        onOpenQuotationStudio={vi.fn()}
      />
    );

    // Must remain on System #2, NOT revert to System #1
    expect(screen.getByText(/ACTIVE: SYSTEM #2 — 12" Secondary Bowl/i)).toBeInTheDocument();
    expect((screen.getByLabelText(/System Name \/ Tag/i) as HTMLInputElement).value).toBe(
      '12" Secondary Bowl'
    );
  });

  it("opens Cost Breakdown modal and closes it when pressing Escape", async () => {
    render(
      <QuoteCalculator
        matrix={sampleMatrix}
        editingQuote={twoSystemQuote}
        onCalculate={onCalculate}
        onSaveNew={onSaveNew}
        onUpdateExisting={onUpdateExisting}
        onClearEditing={vi.fn()}
        onPrintBreakdown={vi.fn()}
        onOpenQuotationStudio={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /View Cost Breakdown/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /View Cost Breakdown/i }));
    expect(screen.getByText(/System Cost & Hours Breakdown/i)).toBeInTheDocument();
    expect(screen.getByText("Basic Bowl & Mounts")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByText(/System Cost & Hours Breakdown/i)).not.toBeInTheDocument();
    });
  });
});
