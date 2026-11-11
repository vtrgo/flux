import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import React from "react";
import { Navigation } from "./Navigation";

const mockUsePathname = vi.fn();
vi.mock("next/navigation", () => ({
  usePathname: () => mockUsePathname(),
}));

describe("Navigation Component", () => {
  it("renders main navigation links without weekly report, departments dropdown, system admin, or separate tracker buttons", () => {
    mockUsePathname.mockReturnValue("/");
    render(<Navigation />);

    expect(screen.getByRole("link", { name: /^Dashboard$/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^Timesheet$/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^Quality \/ PM Hub$/i })).toBeInTheDocument();

    // Verify Weekly Report is removed from main nav (accessed via Dashboard)
    expect(screen.queryByRole("link", { name: /^Weekly Report$/i })).not.toBeInTheDocument();

    // Verify Departments dropdown is removed from main nav
    expect(screen.queryByRole("button", { name: /departments/i })).not.toBeInTheDocument();

    // Verify System Admin is removed from main nav (navigated via user badge in UserMenu)
    expect(screen.queryByRole("link", { name: /system admin/i })).not.toBeInTheDocument();

    // Verify NCR Tracker and Rework Tracker are NOT separate buttons
    expect(screen.queryByRole("link", { name: /^NCR Tracker$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /^Rework Tracker$/i })).not.toBeInTheDocument();
  });

  it("highlights Quality / PM Hub link when visiting /quality, /ncrs, or /rework", () => {
    mockUsePathname.mockReturnValue("/quality");
    const { unmount } = render(<Navigation />);
    expect(screen.getByRole("link", { name: /^Quality \/ PM Hub$/i }).className).toContain("vtr-btn-active");
    unmount();

    mockUsePathname.mockReturnValue("/ncrs");
    const { unmount: unmount2 } = render(<Navigation />);
    expect(screen.getByRole("link", { name: /^Quality \/ PM Hub$/i }).className).toContain("vtr-btn-active");
    unmount2();

    mockUsePathname.mockReturnValue("/rework");
    render(<Navigation />);
    expect(screen.getByRole("link", { name: /^Quality \/ PM Hub$/i }).className).toContain("vtr-btn-active");
  });
});
