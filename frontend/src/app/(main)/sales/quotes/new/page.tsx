"use client";

import React, { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import styles from "../../sales.module.css";
import { usePerfPricing } from "../../../../../hooks/usePerfPricing";
import { usePerfQuotes, SavePerfQuotePayload } from "../../../../../hooks/usePerfQuotes";
import { QuoteCalculator } from "../../../../../components/sales/QuoteCalculator";
import {
  PrintableQuoteModal,
  PrintableQuoteData,
} from "../../../../../components/sales/PrintableQuoteModal";
import { ErrorBoundary } from "../../../../../components/ui/ErrorBoundary";

export default function NewQuotePage() {
  const router = useRouter();
  const { matrix, loading: matrixLoading, error: matrixError } = usePerfPricing();
  const { calculateQuote, createQuote, updateQuote } = usePerfQuotes();
  const [printableData, setPrintableData] = useState<PrintableQuoteData | null>(null);

  const handleSaveNew = useCallback(
    async (payload: SavePerfQuotePayload) => {
      const created = await createQuote(payload);
      router.push(`/sales/quotes/edit?id=${encodeURIComponent(created.id)}`);
      return created;
    },
    [createQuote, router]
  );

  const handleOpenQuotationStudio = useCallback(
    async (meta: {
      customerName: string;
      projectName: string;
      contactName: string;
      status: string;
      notes: string;
      config: SavePerfQuotePayload["config"];
      systems: { system_name: string; quantity: number; config: SavePerfQuotePayload["config"] }[];
    }) => {
      const created = await createQuote({
        customer_name: meta.customerName || "Draft Customer",
        project_name: meta.projectName,
        contact_name: meta.contactName,
        status: meta.status || "draft",
        notes: meta.notes,
        config: meta.config,
        systems: meta.systems.map((s) => ({
          system_name: s.system_name,
          quantity: s.quantity,
          config: s.config,
        })),
      });
      router.push(`/sales/quotes/preview?id=${encodeURIComponent(created.id)}`);
    },
    [createQuote, router]
  );

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>New Performance Quote</h1>
          <p className={styles.subtitle}>
            Configure one or more stainless steel vibratory bowl systems and save to generate a formal quotation.
          </p>
        </div>
      </header>

      {matrixError && (
        <div role="alert" style={{ color: "var(--accent-red, #ff4d4d)", marginBottom: "1rem" }}>
          {matrixError}
        </div>
      )}

      <ErrorBoundary componentName="QuoteCalculator">
        {matrixLoading ? (
          <div className={styles.emptyState}>Loading quoting matrix...</div>
        ) : (
          <QuoteCalculator
            matrix={matrix}
            editingQuote={null}
            onCalculate={calculateQuote}
            onSaveNew={handleSaveNew}
            onUpdateExisting={updateQuote}
            onClearEditing={() => {}}
            onPrintBreakdown={setPrintableData}
            onOpenQuotationStudio={handleOpenQuotationStudio}
          />
        )}
      </ErrorBoundary>

      <PrintableQuoteModal data={printableData} onClose={() => setPrintableData(null)} />
    </main>
  );
}
