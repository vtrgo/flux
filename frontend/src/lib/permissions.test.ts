import { describe, it, expect } from "vitest";
import { canAccessSales } from "./permissions";
import { User } from "../types";

describe("canAccessSales", () => {
  it("returns false when user is null or undefined", () => {
    expect(canAccessSales(null)).toBe(false);
    expect(canAccessSales(undefined)).toBe(false);
  });

  it("grants access to users with sales or admin role (case-insensitive)", () => {
    expect(canAccessSales({ id: "1", username: "sara", role: "sales" } as User)).toBe(true);
    expect(canAccessSales({ id: "2", username: "sara2", role: "Sales" } as User)).toBe(true);
    expect(canAccessSales({ id: "3", username: "root", role: "admin" } as User)).toBe(true);
    expect(canAccessSales({ id: "4", username: "root2", role: "ADMIN" } as User)).toBe(true);
  });

  it("grants access to Tom regardless of role", () => {
    expect(canAccessSales({ id: "5", username: "tom", role: "operator" } as User)).toBe(true);
    expect(canAccessSales({ id: "6", username: "Tom", role: "user" } as User)).toBe(true);
  });

  it("denies access to other roles and usernames", () => {
    expect(canAccessSales({ id: "7", username: "alice", role: "operator" } as User)).toBe(false);
    expect(canAccessSales({ id: "8", username: "bob", role: "manager" } as User)).toBe(false);
    expect(canAccessSales({ id: "9", username: "tomas", role: "operator" } as User)).toBe(false);
  });
});
