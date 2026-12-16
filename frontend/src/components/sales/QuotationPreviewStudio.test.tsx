import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import React from "react";
import { QuotationPreviewStudio } from "./QuotationPreviewStudio";
import { DEFAULT_QUOTE_CONFIG } from "./QuoteCalculator";

describe("QuotationPreviewStudio", () => {
  const onSaveNew = vi.fn();
  const onUpdateExisting = vi.fn();

  const sampleBreakdown = {
    line_items: [
      { category: "Basic Bowl & Mounts", hours: 15, material_cost: 2700, total_cost: 4425 },
      { category: "Air Jets & Pneumatics", hours: 0, material_cost: 550, total_cost: 550 },
    ],
    total_hours: 15,
    total_system_cost: 4975,
    quote_price: 6722.97,
    shop_hourly_rate: 115,
    margin_divisor: 0.74,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    onSaveNew.mockResolvedValue({ quote_number: "PF-2026-0009" });
    onUpdateExisting.mockResolvedValue(undefined);
  });

  it("updates live 4-page preview as fields change and saves formal quotation", async () => {
    render(
      <QuotationPreviewStudio
        customerName="Acme Packaging"
        projectName="High-Speed Cap Feeder"
        contactName="Jane Doe"
        status="draft"
        notes=""
        config={DEFAULT_QUOTE_CONFIG}
        breakdown={sampleBreakdown}
        editingQuote={null}
        onSaveNew={onSaveNew}
        onUpdateExisting={onUpdateExisting}
      />
    );

    const preview = screen.getByLabelText("Live Formal Quotation Preview");
    expect(preview).toHaveTextContent("High-Speed Cap Feeder");
    expect(preview).toHaveTextContent("Acme Packaging");
    expect(preview).toHaveTextContent("$6,722.97");
    expect(preview).toHaveTextContent('24" Stainless Steel (Standard)');

    // Edit Proposal Title and verify live preview updates immediately
    fireEvent.change(screen.getByLabelText(/Proposal Title/i), {
      target: { value: "Custom Dual-Lane Bowl System" },
    });
    expect(preview).toHaveTextContent("Custom Dual-Lane Bowl System");

    // Save formal quotation
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /^Save Quotation$/i }));
    });

    await waitFor(() => {
      expect(onSaveNew).toHaveBeenCalledWith(
        expect.objectContaining({
          customer_name: "Acme Packaging",
          project_name: "Custom Dual-Lane Bowl System",
          document_fields: expect.objectContaining({
            quote_expiry: "30 Days from issue",
            show_line_breakdown: true,
          }),
        })
      );
    });
  });

  it("renders multi-system commercial table and rolled-up total", () => {
    render(
      <QuotationPreviewStudio
        customerName="MultiPack Corp"
        projectName="Dual Feeder Line"
        contactName="Bob"
        status="draft"
        notes=""
        config={DEFAULT_QUOTE_CONFIG}
        breakdown={sampleBreakdown}
        systems={[
          {
            sort_order: 1,
            system_name: '24" Primary Bowl',
            quantity: 2,
            config: DEFAULT_QUOTE_CONFIG,
            breakdown: sampleBreakdown,
            unit_system_cost: 4975,
            unit_quote_price: 6722.97,
            line_total_price: 13445.94,
          },
          {
            sort_order: 2,
            system_name: '12" Secondary Bowl',
            quantity: 1,
            config: { ...DEFAULT_QUOTE_CONFIG, bowl_size: '12"' },
            breakdown: sampleBreakdown,
            unit_system_cost: 3000,
            unit_quote_price: 4054.05,
            line_total_price: 4054.05,
          },
        ]}
        editingQuote={null}
        onSaveNew={onSaveNew}
        onUpdateExisting={onUpdateExisting}
      />
    );

    const preview = screen.getByLabelText("Live Formal Quotation Preview");
    expect(preview).toHaveTextContent('24" Primary Bowl');
    expect(preview).toHaveTextContent('12" Secondary Bowl');
    expect(preview).toHaveTextContent("$13,445.94");
    expect(preview).toHaveTextContent("$17,499.99");
    expect(preview).toHaveTextContent("Section 2: Detailed System Build Breakdown");
    expect(preview).toHaveTextContent('Item 1: 24" Primary Bowl');
    expect(preview).toHaveTextContent('Item 2: 12" Secondary Bowl');
    expect(preview).toHaveTextContent("Basic Bowl & Mounts");
    expect(preview).toHaveTextContent("Air Jets & Pneumatics");
    expect(preview).not.toHaveTextContent("Item 1)");
  });

  it("retains Prepared By and Covering Letter when reloading saved quote or starting a new quote", async () => {
    const { unmount } = render(
      <QuotationPreviewStudio
        customerName="Acme Packaging"
        projectName="Cap Feeder"
        contactName="Jane Doe"
        status="draft"
        notes=""
        config={DEFAULT_QUOTE_CONFIG}
        breakdown={sampleBreakdown}
        editingQuote={{
          id: "q-1",
          quote_number: "PF-2026-0001",
          business_unit: "Performance Feeders",
          customer_name: "Acme Packaging",
          project_name: "Cap Feeder",
          contact_name: "Jane Doe",
          status: "draft",
          config: DEFAULT_QUOTE_CONFIG,
          breakdown: sampleBreakdown,
          document_fields: {
            author: "",
            cover_letter: "",
            tech_specs: "",
            quality_commitment: "",
            quote_expiry: "",
            lead_time: "",
            payment_terms: "",
            show_line_breakdown: false,
          },
          total_system_cost: 4975,
          quote_price: 6722.97,
          notes: "",
          created_at: "2026-12-16T00:00:00Z",
          updated_at: "2026-12-16T00:00:00Z",
        }}
        onSaveNew={onSaveNew}
        onUpdateExisting={onUpdateExisting}
      />
    );

    // Empty saved fields fall back to defaults instead of blanking out
    const authorInput = screen.getByLabelText(/Prepared By/i) as HTMLInputElement;
    expect(authorInput.value).toBe("Performance Feeders Sales Team");

    // Edit Prepared By and Covering Letter, then save
    fireEvent.change(authorInput, { target: { value: "Tom Smith" } });
    fireEvent.change(screen.getByLabelText(/Covering Letter/i), {
      target: { value: "Custom cover letter for Acme." },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /^Update Quotation$/i }));
    });

    expect(onUpdateExisting).toHaveBeenCalledWith(
      "q-1",
      expect.objectContaining({
        document_fields: expect.objectContaining({
          author: "Tom Smith",
          cover_letter: "Custom cover letter for Acme.",
        }),
      })
    );

    unmount();

    // New quote remembers Tom's last-used Prepared By and Covering Letter
    render(
      <QuotationPreviewStudio
        customerName="New Client"
        projectName="Bowl"
        contactName=""
        status="draft"
        notes=""
        config={DEFAULT_QUOTE_CONFIG}
        breakdown={sampleBreakdown}
        editingQuote={null}
        onSaveNew={onSaveNew}
        onUpdateExisting={onUpdateExisting}
      />
    );

    expect((screen.getByLabelText(/Prepared By/i) as HTMLInputElement).value).toBe("Tom Smith");
    expect((screen.getByLabelText(/Covering Letter/i) as HTMLTextAreaElement).value).toBe(
      "Custom cover letter for Acme."
    );
  });

  it("spools formal quote via isolated iframe when Print / Save PDF is clicked", () => {
    vi.useFakeTimers();
    const createSpy = vi.spyOn(document, "createElement");
    render(
      <QuotationPreviewStudio
        customerName="Acme Packaging"
        projectName="Cap Feeder"
        contactName="Jane Doe"
        status="draft"
        notes=""
        config={DEFAULT_QUOTE_CONFIG}
        breakdown={sampleBreakdown}
        editingQuote={null}
        onSaveNew={onSaveNew}
        onUpdateExisting={onUpdateExisting}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Print \/ Save PDF/i }));
    expect(createSpy).toHaveBeenCalledWith("iframe");
    vi.advanceTimersByTime(2500);
    vi.useRealTimers();
    createSpy.mockRestore();
  });
});
