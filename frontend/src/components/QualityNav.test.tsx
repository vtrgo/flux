import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import React from "react";
import { QualityNav } from "./QualityNav";

vi.mock("next/navigation", () => ({
  usePathname: vi.fn().mockReturnValue("/quality"),
}));

describe("QualityNav Component", () => {
  it("renders all three quality sub-navigation links", () => {
    render(<QualityNav current="issues" />);

    const issuesLink = screen.getByRole("link", { name: /quality issues/i });
    const ncrsLink = screen.getByRole("link", { name: /ncr tracker/i });
    const reworkLink = screen.getByRole("link", { name: /rework operations/i });

    expect(issuesLink).toBeInTheDocument();
    expect(issuesLink).toHaveAttribute("href", "/quality");
    expect(issuesLink).toHaveAttribute("aria-current", "page");

    expect(ncrsLink).toBeInTheDocument();
    expect(ncrsLink).toHaveAttribute("href", "/ncrs");
    expect(ncrsLink).not.toHaveAttribute("aria-current");

    expect(reworkLink).toBeInTheDocument();
    expect(reworkLink).toHaveAttribute("href", "/rework");
    expect(reworkLink).not.toHaveAttribute("aria-current");
  });

  it("marks NCR tracker as active when specified", () => {
    render(<QualityNav current="ncrs" />);
    const ncrsLink = screen.getByRole("link", { name: /ncr tracker/i });
    expect(ncrsLink).toHaveAttribute("aria-current", "page");
  });

  it("marks Rework Operations as active when specified", () => {
    render(<QualityNav current="rework" />);
    const reworkLink = screen.getByRole("link", { name: /rework operations/i });
    expect(reworkLink).toHaveAttribute("aria-current", "page");
  });
});
