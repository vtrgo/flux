import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import React from "react";
import { PricingMatrixGrid } from "./PricingMatrixGrid";
import { PerfTableDef } from "../../types";

const sampleTable: PerfTableDef = {
  tableName: "perf_air_jets",
  title: "Air Jets Pricing",
  description: "Base pneumatic air jet manifold pricing.",
  keyColumns: ["jet_count"],
  columns: [
    { key: "jet_count", label: "Jet Count", format: "key" },
    { key: "price", label: "Price", format: "currency" },
  ],
};

describe("PricingMatrixGrid", () => {
  const onSave = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    onSave.mockResolvedValue(undefined);
  });

  it("renders rows, tracks dirty cells, supports discard, and saves only modified rows", async () => {
    render(
      <PricingMatrixGrid
        tableDef={sampleTable}
        rows={[
          { jet_count: 1, price: 375 },
          { jet_count: 2, price: 400 },
        ]}
        onSave={onSave}
      />
    );

    expect(screen.queryByRole("button", { name: /Save Changes/i })).not.toBeInTheDocument();

    const input1 = screen.getByLabelText("1 Price") as HTMLInputElement;
    fireEvent.change(input1, { target: { value: "390" } });

    expect(screen.getByText(/1 unsaved cell/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Save Changes/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Discard/i }));
    expect(input1.value).toBe("375");
    expect(screen.queryByRole("button", { name: /Save Changes/i })).not.toBeInTheDocument();

    fireEvent.change(input1, { target: { value: "410" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Save Changes/i }));
    });

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith("perf_air_jets", [{ jet_count: 1, price: 410 }]);
    });
    expect(screen.getByRole("status")).toHaveTextContent("Saved 1 row(s).");
  });
});
