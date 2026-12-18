"use client";

import React, { useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "../sales.module.css";
import { usePerfQuotes } from "../../../../hooks/usePerfQuotes";
import { SavedQuotesList } from "../../../../components/sales/SavedQuotesList";
import {
  PrintableQuoteModal,
  PrintableQuoteData,
} from "../../../../components/sales/PrintableQuoteModal";
import { ErrorBoundary } from "../../../../components/ui/ErrorBoundary";
import { SavedPerfQuote } from "../../../../types";

export default function SalesQuotesDirectoryPage() {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [printableData, setPrintableData] = useState<PrintableQuoteData | null>(null);

  const { quotes, loading, deleteQuote } = usePerfQuotes({
    status: statusFilter,
    q: searchQuery,
  });

  const handleEditQuote = useCallback(
    (quote: SavedPerfQuote) => {
      router.push(`/sales/quotes/edit?id=${encodeURIComponent(quote.id)}`);
    },
    [router]
  );

  const handleOpenQuotation = useCallback(
    (quote: SavedPerfQuote) => {
      router.push(`/sales/quotes/preview?id=${encodeURIComponent(quote.id)}`);
    },
    [router]
  );

  const handlePrintQuote = useCallback((quote: SavedPerfQuote) => {
    setPrintableData({
      quoteNumber: quote.quote_number,
      customerName: quote.customer_name,
      projectName: quote.project_name,
      contactName: quote.contact_name,
      notes: quote.notes,
      breakdown: quote.breakdown,
    });
  }, []);

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Saved Quotes</h1>
          <p className={styles.subtitle}>
            Search, filter, edit, or generate formal quotations for Performance Feeders systems.
          </p>
        </div>
        <Link href="/sales/quotes/new" className="vtr-btn">
          + New Quote
        </Link>
      </header>

      <div
        style={{
          display: "flex",
          gap: "0.75rem",
          marginBottom: "1.5rem",
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <input
          type="search"
          aria-label="Search quotes"
          className={styles.input}
          style={{ flex: "1 1 260px" }}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by customer, quote #, or project..."
        />
        <select
          aria-label="Filter by status"
          className={styles.input}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Statuses</option>
          <option value="draft">Draft</option>
          <option value="sent">Sent</option>
          <option value="accepted">Accepted</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      <ErrorBoundary componentName="SavedQuotesList">
        <SavedQuotesList
          quotes={quotes}
          loading={loading}
          onEditQuote={handleEditQuote}
          onOpenQuotation={handleOpenQuotation}
          onPrintQuote={handlePrintQuote}
          onDeleteQuote={deleteQuote}
        />
      </ErrorBoundary>

      <PrintableQuoteModal data={printableData} onClose={() => setPrintableData(null)} />
    </main>
  );
}
