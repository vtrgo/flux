"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import styles from "../../sales.module.css";
import { usePerfQuote, usePerfQuotes } from "../../../../../hooks/usePerfQuotes";
import { QuotationPreviewStudio } from "../../../../../components/sales/QuotationPreviewStudio";
import { ErrorBoundary } from "../../../../../components/ui/ErrorBoundary";

function QuotePreviewContent() {
  const searchParams = useSearchParams();
  const quoteId = searchParams.get("id");

  const { quote, loading, error } = usePerfQuote(quoteId);
  const { createQuote, updateQuote } = usePerfQuotes();

  if (!quoteId) {
    return (
      <main className={styles.container}>
        <div className={styles.emptyState}>
          No quote ID specified.{" "}
          <Link href="/sales/quotes" style={{ color: "var(--vtr-theme-primary)" }}>
            Select a saved quote
          </Link>
          .
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <main className={styles.container}>
        <div className={styles.emptyState}>Loading formal quotation studio...</div>
      </main>
    );
  }

  if (error || !quote) {
    return (
      <main className={styles.container}>
        <div className={styles.emptyState}>
          {error || "Quote not found."}{" "}
          <Link href="/sales/quotes" style={{ color: "var(--vtr-theme-primary)" }}>
            Return to Saved Quotes
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.container}>
      <ErrorBoundary componentName="QuotationPreviewStudio">
        <QuotationPreviewStudio
          quoteNumber={quote.quote_number}
          customerName={quote.customer_name}
          projectName={quote.project_name}
          contactName={quote.contact_name}
          status={quote.status}
          notes={quote.notes}
          config={quote.config}
          breakdown={quote.breakdown}
          systems={quote.systems}
          editingQuote={quote}
          onSaveNew={createQuote}
          onUpdateExisting={updateQuote}
        />
      </ErrorBoundary>
    </main>
  );
}

export default function QuotePreviewPage() {
  return (
    <Suspense fallback={<div style={{ padding: "2rem" }}>Loading Formal Quotation...</div>}>
      <QuotePreviewContent />
    </Suspense>
  );
}
