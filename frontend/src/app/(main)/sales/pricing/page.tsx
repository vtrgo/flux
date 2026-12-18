"use client";

import React, { useState } from "react";
import styles from "../sales.module.css";
import { usePerfPricing } from "../../../../hooks/usePerfPricing";
import { PERF_PRICING_GROUPS } from "../../../../components/sales/pricingSchemas";
import { PricingMatrixGrid } from "../../../../components/sales/PricingMatrixGrid";
import { ErrorBoundary } from "../../../../components/ui/ErrorBoundary";

export default function SalesPricingMatrixPage() {
  const { matrix, loading, error, saveTable } = usePerfPricing();
  const [activeGroupId, setActiveGroupId] = useState<string>(PERF_PRICING_GROUPS[0].id);

  const activeGroup =
    PERF_PRICING_GROUPS.find((g) => g.id === activeGroupId) || PERF_PRICING_GROUPS[0];

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Performance Feeders — Pricing Matrix</h1>
          <p className={styles.subtitle}>
            Manage Stainless Steel Vibratory Bowl rates, hours, options, and hopper pricing.
          </p>
        </div>
      </header>

      <div className={styles.tabs} role="tablist" aria-label="Pricing Matrix Categories">
        {PERF_PRICING_GROUPS.map((group) => (
          <button
            key={group.id}
            type="button"
            role="tab"
            aria-selected={group.id === activeGroup.id}
            onClick={() => setActiveGroupId(group.id)}
            className={`${styles.tabButton} ${
              group.id === activeGroup.id ? styles.tabButtonActive : ""
            }`}
          >
            {group.label}
          </button>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          style={{
            padding: "0.75rem 1rem",
            marginBottom: "1rem",
            borderRadius: "4px",
            border: "1px solid var(--accent-red, #ff4d4d)",
            color: "var(--accent-red, #ff4d4d)",
          }}
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className={styles.emptyState}>Loading pricing matrix...</div>
      ) : (
        <ErrorBoundary componentName="PricingMatrixGrid">
          <div className={styles.orderList}>
            {activeGroup.tables.map((tableDef) => (
              <PricingMatrixGrid
                key={tableDef.tableName}
                tableDef={tableDef}
                rows={matrix[tableDef.tableName] || []}
                onSave={saveTable}
              />
            ))}
          </div>
        </ErrorBoundary>
      )}
    </main>
  );
}
