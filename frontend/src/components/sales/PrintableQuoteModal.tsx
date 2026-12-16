"use client";

import React from "react";
import { Modal } from "../ui/Modal";
import { PerformanceQuoteBreakdown } from "../../types";

export interface PrintableQuoteData {
  quoteNumber?: string;
  customerName: string;
  projectName: string;
  contactName: string;
  notes: string;
  breakdown: PerformanceQuoteBreakdown;
}

interface PrintableQuoteModalProps {
  data: PrintableQuoteData | null;
  onClose: () => void;
}

function formatMoney(v: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(v);
}

export function PrintableQuoteModal({ data, onClose }: PrintableQuoteModalProps) {
  if (!data) return null;

  const nonZeroItems = data.breakdown.line_items.filter(
    (it) => it.total_cost > 0 || it.hours > 0
  );

  return (
    <Modal
      isOpen={Boolean(data)}
      onClose={onClose}
      title={data.quoteNumber ? `Quote ${data.quoteNumber}` : "Performance Feeders Quote"}
      subtitle="GFG — Performance Feeders (Stainless Steel Vibratory Bowls)"
      size="lg"
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: "0.75rem",
            padding: "0.85rem",
            background: "var(--bg-primary)",
            border: "1px solid var(--border-color)",
            borderRadius: "6px",
            fontSize: "0.875rem",
          }}
        >
          <div>
            <div style={{ fontSize: "0.7rem", color: "var(--text-secondary)", fontFamily: "var(--font-mono)" }}>
              CUSTOMER
            </div>
            <strong>{data.customerName}</strong>
          </div>
          {data.projectName && (
            <div>
              <div style={{ fontSize: "0.7rem", color: "var(--text-secondary)", fontFamily: "var(--font-mono)" }}>
                PROJECT
              </div>
              <strong>{data.projectName}</strong>
            </div>
          )}
          {data.contactName && (
            <div>
              <div style={{ fontSize: "0.7rem", color: "var(--text-secondary)", fontFamily: "var(--font-mono)" }}>
                CONTACT
              </div>
              <strong>{data.contactName}</strong>
            </div>
          )}
        </div>

        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.875rem" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid var(--border-color)", textAlign: "left" }}>
              <th style={{ padding: "0.5rem 0.25rem" }}>Category</th>
              <th style={{ padding: "0.5rem 0.25rem", textAlign: "right" }}>Hours</th>
              <th style={{ padding: "0.5rem 0.25rem", textAlign: "right" }}>Material</th>
              <th style={{ padding: "0.5rem 0.25rem", textAlign: "right" }}>Cost</th>
            </tr>
          </thead>
          <tbody>
            {nonZeroItems.map((it) => (
              <tr key={it.category} style={{ borderBottom: "1px solid var(--border-color)" }}>
                <td style={{ padding: "0.5rem 0.25rem" }}>{it.category}</td>
                <td style={{ padding: "0.5rem 0.25rem", textAlign: "right", fontFamily: "var(--font-mono)" }}>
                  {it.hours}
                </td>
                <td style={{ padding: "0.5rem 0.25rem", textAlign: "right", fontFamily: "var(--font-mono)" }}>
                  {formatMoney(it.material_cost)}
                </td>
                <td style={{ padding: "0.5rem 0.25rem", textAlign: "right", fontFamily: "var(--font-mono)" }}>
                  {formatMoney(it.total_cost)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "0.85rem 1rem",
            background: "var(--bg-primary)",
            border: "1px solid var(--border-color)",
            borderRadius: "6px",
          }}
        >
          <span style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
            Total Hours: <strong>{data.breakdown.total_hours}</strong> | System Cost:{" "}
            <strong>{formatMoney(data.breakdown.total_system_cost)}</strong>
          </span>
          <span
            style={{
              fontSize: "1.2rem",
              fontWeight: 700,
              color: "var(--vtr-theme-primary)",
              fontFamily: "var(--font-mono)",
            }}
          >
            Quote Price: {formatMoney(data.breakdown.quote_price)}
          </span>
        </div>

        {data.notes && (
          <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
            <strong>Notes:</strong> {data.notes}
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
          <button type="button" className="vtr-btn vtr-btn-secondary" onClick={onClose}>
            Close
          </button>
          <button type="button" className="vtr-btn" onClick={() => window.print()}>
            Print / Save PDF
          </button>
        </div>
      </div>
    </Modal>
  );
}
