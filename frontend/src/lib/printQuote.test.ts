import { describe, it, expect, vi, afterEach } from "vitest";
import { buildFormalQuotePrintHtml, printFormalQuoteDocument } from "./printQuote";
import { DEFAULT_QUOTE_CONFIG } from "../components/sales/QuoteCalculator";
import { DEFAULT_DOCUMENT_FIELDS } from "../components/sales/QuotationPreviewStudio";

describe("printQuote", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("builds a 5-page US Letter portrait HTML document with escaped content", () => {
    const html = buildFormalQuotePrintHtml({
      quoteId: "PF-2026-0042",
      dateStr: "December 16, 2026",
      client: "Acme <Packaging> & Co",
      title: '24" Vibratory Bowl System',
      contact: "Jane Doe",
      notes: "Ship via flatbed",
      docFields: {
        ...DEFAULT_DOCUMENT_FIELDS,
        author: "Tom Smith",
        tech_specs: "480 PPM target rate",
      },
      systems: [
        {
          sort_order: 1,
          system_name: '24" Primary Bowl',
          quantity: 2,
          config: DEFAULT_QUOTE_CONFIG,
          breakdown: {
            line_items: [
              { category: "Basic Bowl & Mounts", hours: 15, material_cost: 2700, total_cost: 4425 },
            ],
            total_hours: 15,
            total_system_cost: 4425,
            quote_price: 5979.73,
            shop_hourly_rate: 115,
            margin_divisor: 0.74,
          },
          unit_system_cost: 4425,
          unit_quote_price: 5979.73,
          line_total_price: 11959.46,
        },
      ],
      totalQuotePrice: 11959.46,
    });

    expect(html).toContain("size: letter portrait;");
    expect(html).toContain("margin: 0.5in;");
    expect(html).toContain("Page 1 of 5");
    expect(html).toContain("Page 2 of 5");
    expect(html).toContain("Page 3 of 5");
    expect(html).toContain("Page 4 of 5");
    expect(html).toContain("Page 5 of 5");
    expect(html).toContain("Acme &lt;Packaging&gt; &amp; Co");
    expect(html).toContain("Tom Smith");
    expect(html).toContain("$11,959.46");
    expect(html).toContain("480 PPM target rate");
  });

  it("spools HTML through a hidden isolated iframe", () => {
    vi.useFakeTimers();
    const createSpy = vi.spyOn(document, "createElement");
    const ok = printFormalQuoteDocument("<html><body>Test</body></html>");
    expect(ok).toBe(true);
    expect(createSpy).toHaveBeenCalledWith("iframe");

    const iframe = document.querySelector("iframe");
    expect(iframe).not.toBeNull();

    vi.advanceTimersByTime(2500);
    expect(document.querySelector("iframe")).toBeNull();
    vi.useRealTimers();
  });
});
