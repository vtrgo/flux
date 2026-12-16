"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import styles from "./sales.module.css";
import { usePerfQuotes } from "../../../hooks/usePerfQuotes";

function formatMoney(v: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(v);
}

export default function SalesOverviewPage() {
  const { quotes, loading } = usePerfQuotes();

  const stats = useMemo(() => {
    let draftCount = 0;
    let sentCount = 0;
    let acceptedCount = 0;
    let activePipelineValue = 0;

    for (const q of quotes) {
      if (q.status === "draft") draftCount += 1;
      if (q.status === "sent") sentCount += 1;
      if (q.status === "accepted") acceptedCount += 1;
      if (q.status !== "archived") activePipelineValue += q.quote_price || 0;
    }

    return { draftCount, sentCount, acceptedCount, activePipelineValue };
  }, [quotes]);

  const recentQuotes = useMemo(() => quotes.slice(0, 5), [quotes]);

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Sales &amp; Quoting Overview</h1>
          <p className={styles.subtitle}>
            GFG — Performance Feeders (Stainless Steel Vibratory Bowls)
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <Link href="/sales/pricing" className="vtr-btn vtr-btn-secondary">
            Pricing Matrix
          </Link>
          <Link href="/sales/quotes/new" className="vtr-btn">
            + New Quote
          </Link>
        </div>
      </header>

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "1rem",
          marginBottom: "2rem",
        }}
      >
        <div className={styles.orderCard}>
          <span className={styles.label}>Active Pipeline Value</span>
          <strong style={{ fontSize: "1.5rem", fontFamily: "var(--font-mono)", color: "var(--vtr-theme-primary)" }}>
            {formatMoney(stats.activePipelineValue)}
          </strong>
        </div>
        <div className={styles.orderCard}>
          <span className={styles.label}>Draft Quotes</span>
          <strong style={{ fontSize: "1.5rem", fontFamily: "var(--font-mono)" }}>
            {stats.draftCount}
          </strong>
        </div>
        <div className={styles.orderCard}>
          <span className={styles.label}>Sent Quotes</span>
          <strong style={{ fontSize: "1.5rem", fontFamily: "var(--font-mono)" }}>
            {stats.sentCount}
          </strong>
        </div>
        <div className={styles.orderCard}>
          <span className={styles.label}>Accepted Quotes</span>
          <strong style={{ fontSize: "1.5rem", fontFamily: "var(--font-mono)" }}>
            {stats.acceptedCount}
          </strong>
        </div>
      </section>

      <section>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "1rem",
          }}
        >
          <h2 style={{ margin: 0, fontSize: "1.15rem" }}>Recent Quotes</h2>
          <Link href="/sales/quotes" style={{ color: "var(--vtr-theme-primary)", fontSize: "0.875rem" }}>
            View All Quotes →
          </Link>
        </div>

        {loading ? (
          <div className={styles.emptyState}>Loading recent quotes...</div>
        ) : recentQuotes.length === 0 ? (
          <div className={styles.emptyState}>
            No quotes yet.{" "}
            <Link href="/sales/quotes/new" style={{ color: "var(--vtr-theme-primary)" }}>
              Create your first quote
            </Link>
            .
          </div>
        ) : (
          <div className={styles.orderList}>
            {recentQuotes.map((q) => (
              <div key={q.id} className={styles.orderCard}>
                <div className={styles.orderHeader}>
                  <div>
                    <h3 className={styles.orderTitle}>
                      <span style={{ color: "var(--vtr-theme-primary)", fontFamily: "var(--font-mono)", marginRight: "0.5rem" }}>
                        {q.quote_number}
                      </span>
                      {q.customer_name}
                    </h3>
                    <div className={styles.orderSubtitle}>
                      {q.project_name && <span>{q.project_name}</span>}
                      <span>Status: {q.status}</span>
                      <strong>{formatMoney(q.quote_price)}</strong>
                    </div>
                  </div>
                  <div className={styles.actions}>
                    <Link
                      href={`/sales/quotes/edit?id=${encodeURIComponent(q.id)}`}
                      className="vtr-btn vtr-btn-secondary"
                    >
                      Configure
                    </Link>
                    <Link
                      href={`/sales/quotes/preview?id=${encodeURIComponent(q.id)}`}
                      className="vtr-btn vtr-btn-secondary"
                    >
                      Formal Quote
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
