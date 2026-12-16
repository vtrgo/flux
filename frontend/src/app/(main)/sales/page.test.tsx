import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import React from "react";
import SalesLayout from "./layout";
import SalesOverviewPage from "./page";
import SalesQuotesDirectoryPage from "./quotes/page";
import SalesPricingMatrixPage from "./pricing/page";
import { SalesNav } from "../../../components/sales/SalesNav";
import { fetchApi } from "../../../lib/api";
import { useAuth } from "../../../contexts/AuthContext";

const mockReplace = vi.fn();
const mockPush = vi.fn();
const mockPathname = vi.fn(() => "/sales");
const mockSearchParams = vi.fn(() => new URLSearchParams());

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace, push: mockPush }),
  usePathname: () => mockPathname(),
  useSearchParams: () => mockSearchParams(),
}));

vi.mock("../../../contexts/AuthContext", () => ({
  useAuth: vi.fn(),
}));

vi.mock("../../../components/SSEProvider", () => ({
  useSSE: vi.fn(),
}));

vi.mock("../../../lib/api", () => ({
  fetchApi: vi.fn(),
}));

describe("SalesLayout & SalesNav", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPathname.mockReturnValue("/sales");
    mockSearchParams.mockReturnValue(new URLSearchParams());
  });

  it("renders children and SalesNav for sales role, admin role, and Tom", () => {
    for (const user of [
      { id: "1", username: "sara", role: "sales" },
      { id: "2", username: "admin1", role: "admin" },
      { id: "3", username: "tom", role: "operator" },
    ]) {
      (useAuth as any).mockReturnValue({ user, loading: false });
      const { unmount } = render(
        <SalesLayout>
          <div>Sales Content</div>
        </SalesLayout>
      );
      expect(screen.getByText("Sales Content")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /^Overview$/i })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /^Quotes$/i })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /^\+ New Quote$/i })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /^Pricing Matrix$/i })).toBeInTheDocument();
      unmount();
    }
  });

  it("renders contextual Configurator and Formal Quotation links when editing a quote", () => {
    mockPathname.mockReturnValue("/sales/quotes/edit");
    mockSearchParams.mockReturnValue(new URLSearchParams("id=q-123"));
    render(<SalesNav />);

    expect(screen.getByRole("link", { name: /^Configurator$/i })).toHaveAttribute(
      "href",
      "/sales/quotes/edit?id=q-123"
    );
    expect(screen.getByRole("link", { name: /^Formal Quotation$/i })).toHaveAttribute(
      "href",
      "/sales/quotes/preview?id=q-123"
    );
  });

  it("renders 403 Forbidden and redirects unauthorized users", async () => {
    (useAuth as any).mockReturnValue({
      user: { id: "4", username: "alice", role: "operator" },
      loading: false,
    });

    render(
      <SalesLayout>
        <div>Sales Content</div>
      </SalesLayout>
    );

    expect(screen.queryByText("Sales Content")).not.toBeInTheDocument();
    expect(screen.getByText("403 Forbidden")).toBeInTheDocument();
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/");
    });
  });
});

describe("Sales Route Pages", () => {
  const sampleQuotes = [
    {
      id: "q-1",
      quote_number: "PF-2026-0001",
      business_unit: "Performance Feeders",
      customer_name: "Acme Corp",
      project_name: "Bowl Feeder",
      contact_name: "Jane",
      status: "draft",
      config: { bowl_size: '24"' },
      breakdown: { line_items: [], total_hours: 25, total_system_cost: 6125, quote_price: 8277.03 },
      systems: [{ system_name: '24" Bowl', quantity: 1, line_total_price: 8277.03 }],
      total_system_cost: 6125,
      quote_price: 8277.03,
      notes: "",
      created_at: "2026-12-16T00:00:00Z",
      updated_at: "2026-12-16T00:00:00Z",
    },
  ];

  const sampleMatrix = {
    perf_bowl_base_pricing: [],
    perf_bowl_adder_hours: [],
    perf_bowl_accessories: [],
    perf_bowl_coatings: [],
    perf_air_jets: [{ jet_count: 1, price: 375 }],
    perf_std_labor_hours: [],
    perf_track_vibratory: [],
    perf_track_gravity: [],
    perf_multiple_hardening: [],
    perf_center_drives: [],
    perf_center_drive_options: [],
    perf_hopper_pricing: [],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (fetchApi as any).mockImplementation((url: string) => {
      if (url === "sales/performance/quotes") return Promise.resolve(sampleQuotes);
      if (url === "sales/performance/pricing") return Promise.resolve(sampleMatrix);
      return Promise.resolve({ status: "updated" });
    });
  });

  it("renders SalesOverviewPage with pipeline summary and quote links", async () => {
    await act(async () => {
      render(<SalesOverviewPage />);
    });

    expect(screen.getByText(/Sales & Quoting Overview/i)).toBeInTheDocument();
    expect(screen.getByText("PF-2026-0001")).toBeInTheDocument();
    expect(screen.getAllByText("$8,277.03").length).toBeGreaterThan(0);
  });

  it("renders SalesQuotesDirectoryPage and passes search/status filters to backend", async () => {
    await act(async () => {
      render(<SalesQuotesDirectoryPage />);
    });

    expect(screen.getByText("Saved Quotes")).toBeInTheDocument();
    expect(screen.getByText("PF-2026-0001")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Filter by status/i), { target: { value: "sent" } });
    await waitFor(() => {
      expect(fetchApi).toHaveBeenCalledWith("sales/performance/quotes", {
        params: { status: "sent" },
      });
    });
  });

  it("renders SalesPricingMatrixPage and saves table updates", async () => {
    await act(async () => {
      render(<SalesPricingMatrixPage />);
    });

    fireEvent.click(screen.getByRole("tab", { name: /Pneumatics & Labor/i }));
    const jetPriceInput = screen.getByLabelText("1 Price");
    fireEvent.change(jetPriceInput, { target: { value: "425" } });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Save Changes/i }));
    });

    await waitFor(() => {
      expect(fetchApi).toHaveBeenCalledWith(
        "sales/performance/pricing/perf_air_jets",
        expect.objectContaining({
          method: "PUT",
          body: JSON.stringify({ rows: [{ jet_count: 1, price: 425 }] }),
        })
      );
    });
  });
});
