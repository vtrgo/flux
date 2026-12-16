"use client";

import React, { useState, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import styles from "../../sales.module.css";
import { usePerfPricing } from "../../../../../hooks/usePerfPricing";
import { usePerfQuote, usePerfQuotes } from "../../../../../hooks/usePerfQuotes";
import { QuoteCalculator } from "../../../../../components/sales/QuoteCalculator";
import {
  PrintableQuoteModal,
  PrintableQuoteData,
} from "../../../../../components/sales/PrintableQuoteModal";
import { ErrorBoundary } from "../../../../../components/ui/ErrorBoundary";

function EditQuoteContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const quoteId = searchParams.get("id");

  const { matrix, loading: matrixLoading } = usePerfPricing();
  const { quote, loading: quoteLoading, error: quoteError } = usePerfQuote(quoteId);
  const { calculateQuote, createQuote, updateQuote } = usePerfQuotes();
  const [printableData, setPrintableData] = useState<PrintableQuoteData | null>(null);

  const handleOpenQuotationStudio = useCallback(() => {
    if (!quoteId) return;
    router.push(`/sales/quotes/preview?id=${encodeURIComponent(quoteId)}`);
  }, [quoteId, router]);

  if (!quoteId) {
    return (
      <main className={styles.container}>
        <div className={styles.emptyState}>
          No quote ID specified.{" "}
          <Link href="/sales/quotes" style={{ color: "var(--vtr-theme-primary)" }}>
            Browse saved quotes
          </Link>
          .
        </div>
      </main>
    );
  }

  if (quoteLoading || matrixLoading) {
    return (
      <main className={styles.container}>
        <div className={styles.emptyState}>Loading quote configurator...</div>
      </main>
    );
  }

  if (quoteError || !quote) {
    return (
      <main className={styles.container}>
        <div className={styles.emptyState}>
          {quoteError || "Quote not found."}{" "}
          <Link href="/sales/quotes" style={{ color: "var(--vtr-theme-primary)" }}>
            Return to Saved Quotes
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>
            Edit Quote {quote.quote_number} — {quote.customer_name}
          </h1>
          <p className={styles.subtitle}>
            Configure systems and pricing, then open the Formal Quotation studio.
          </p>
        </div>
      </header>

      <ErrorBoundary componentName="QuoteCalculator">
        <QuoteCalculator
          matrix={matrix}
          editingQuote={quote}
          onCalculate={calculateQuote}
          onSaveNew={createQuote}
          onUpdateExisting={updateQuote}
          onClearEditing={() => router.push("/sales/quotes/new")}
          onPrintBreakdown={setPrintableData}
          onOpenQuotationStudio={handleOpenQuotationStudio}
        />
      </ErrorBoundary>

      <PrintableQuoteModal data={printableData} onClose={() => setPrintableData(null)} />
    </main>
  );
}

export default function EditQuotePage() {
  return (
    <Suspense fallback={<div style={{ padding: "2rem" }}>Loading Quote Editor...</div>}>
      <EditQuoteContent />
    </Suspense>
  );
}
