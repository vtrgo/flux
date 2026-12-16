"use client";

import React, { useState, useCallback } from "react";
import { SavedPerfQuote } from "../../types";
import { ConfirmDialog } from "../ui/ConfirmDialog";

interface SavedQuotesListProps {
  quotes: SavedPerfQuote[];
  loading: boolean;
  onEditQuote: (quote: SavedPerfQuote) => void;
  onOpenQuotation: (quote: SavedPerfQuote) => void;
  onPrintQuote: (quote: SavedPerfQuote) => void;
  onDeleteQuote: (id: string) => Promise<void>;
}

function formatMoney(v: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(v);
}

export function SavedQuotesList({
  quotes,
  loading,
  onEditQuote,
  onOpenQuotation,
  onPrintQuote,
  onDeleteQuote,
}: SavedQuotesListProps) {
  const [deleteTarget, setDeleteTarget] = useState<SavedPerfQuote | null>(null);

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    await onDeleteQuote(deleteTarget.id);
    setDeleteTarget(null);
  }, [deleteTarget, onDeleteQuote]);

  if (loading) {
    return (
      <div
        style={{
          padding: "2rem",
          textAlign: "center",
          color: "var(--text-secondary)",
          background: "var(--bg-secondary)",
          borderRadius: "8px",
          border: "1px solid var(--border-color)",
        }}
      >
        Loading saved quotes...
      </div>
    );
  }

  if (quotes.length === 0) {
    return (
      <div
        style={{
          padding: "2rem",
          textAlign: "center",
          color: "var(--text-secondary)",
          background: "var(--bg-secondary)",
          borderRadius: "8px",
          border: "1px solid var(--border-color)",
        }}
      >
        No saved quotes yet. Use the Quote Calculator to create your first quote.
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      {quotes.map((q) => (
        <div
          key={q.id}
          style={{
            background: "var(--bg-secondary)",
            border: "1px solid var(--border-color)",
            borderLeft: "4px solid var(--vtr-theme-primary)",
            borderRadius: "8px",
            padding: "1.25rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "1rem",
            flexWrap: "wrap",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
              <span
                style={{
                  fontFamily: "var(--font-mono)",
                  fontWeight: 700,
                  color: "var(--vtr-theme-primary)",
                }}
              >
                {q.quote_number}
              </span>
              <strong style={{ fontSize: "1.1rem", color: "var(--text-primary)" }}>
                {q.customer_name}
              </strong>
              {q.project_name && (
                <span style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>
                  — {q.project_name}
                </span>
              )}
              <span
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.72rem",
                  textTransform: "uppercase",
                  padding: "0.15rem 0.5rem",
                  borderRadius: "4px",
                  border: "1px solid var(--border-color)",
                  color: "var(--text-secondary)",
                }}
              >
                {q.status}
              </span>
            </div>
            <div
              style={{
                marginTop: "0.35rem",
                fontSize: "0.85rem",
                color: "var(--text-secondary)",
                display: "flex",
                gap: "1rem",
                flexWrap: "wrap",
              }}
            >
              <span>
                {q.systems && q.systems.length > 0
                  ? `${q.systems.length} ${q.systems.length === 1 ? "System" : "Systems"} (${q.systems.reduce(
                      (sum, s) => sum + s.quantity,
                      0
                    )} units)`
                  : `Bowl: ${q.config?.bowl_size || "None"}`}
              </span>
              <span>System Cost: {formatMoney(q.total_system_cost)}</span>
              <span style={{ color: "var(--text-primary)", fontWeight: 600 }}>
                Quote Price: {formatMoney(q.quote_price)}
              </span>
            </div>
          </div>

          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <button
              type="button"
              className="vtr-btn vtr-btn-secondary"
              onClick={() => onEditQuote(q)}
            >
              Load in Calculator
            </button>
            <button
              type="button"
              className="vtr-btn vtr-btn-secondary"
              onClick={() => onOpenQuotation(q)}
            >
              Formal Quote
            </button>
            <button
              type="button"
              className="vtr-btn vtr-btn-secondary"
              onClick={() => onPrintQuote(q)}
            >
              Print
            </button>
            <button
              type="button"
              className="vtr-btn vtr-btn-secondary"
              style={{ color: "var(--accent-red)", borderColor: "var(--accent-red)" }}
              onClick={() => setDeleteTarget(q)}
            >
              Delete
            </button>
          </div>
        </div>
      ))}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Saved Quote"
        message={`Delete quote ${deleteTarget?.quote_number ?? ""} for ${
          deleteTarget?.customer_name ?? ""
        }? This cannot be undone.`}
        confirmLabel="Delete Quote"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
