"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import styles from "./SalesNav.module.css";

function normalizePath(path: string | null): string {
  if (!path) return "";
  return path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
}

export function SalesNav() {
  const pathname = normalizePath(usePathname());
  const searchParams = useSearchParams();
  const quoteId = searchParams.get("id");

  const isOverview = pathname === "/sales";
  const isQuotes = pathname === "/sales/quotes";
  const isNew = pathname === "/sales/quotes/new";
  const isEdit = pathname === "/sales/quotes/edit";
  const isPreview = pathname === "/sales/quotes/preview";
  const isPricing = pathname === "/sales/pricing";

  return (
    <nav className={`${styles.navBar} no-print`} aria-label="Sales Quoting Navigation">
      <div className={styles.tabGroup}>
        <Link
          href="/sales"
          className={`${styles.tab} ${isOverview ? styles.activeTab : ""}`}
          aria-current={isOverview ? "page" : undefined}
        >
          Overview
        </Link>
        <Link
          href="/sales/quotes"
          className={`${styles.tab} ${isQuotes ? styles.activeTab : ""}`}
          aria-current={isQuotes ? "page" : undefined}
        >
          Quotes
        </Link>
        <Link
          href="/sales/quotes/new"
          className={`${styles.tab} ${isNew ? styles.activeTab : ""}`}
          aria-current={isNew ? "page" : undefined}
        >
          + New Quote
        </Link>
        <Link
          href="/sales/pricing"
          className={`${styles.tab} ${isPricing ? styles.activeTab : ""}`}
          aria-current={isPricing ? "page" : undefined}
        >
          Pricing Matrix
        </Link>
      </div>

      {quoteId && (isEdit || isPreview) && (
        <div className={styles.contextGroup} aria-label="Active Quote Views">
          <Link
            href={`/sales/quotes/edit?id=${encodeURIComponent(quoteId)}`}
            className={`${styles.tab} ${isEdit ? styles.activeTab : ""}`}
            aria-current={isEdit ? "page" : undefined}
          >
            Configurator
          </Link>
          <Link
            href={`/sales/quotes/preview?id=${encodeURIComponent(quoteId)}`}
            className={`${styles.tab} ${isPreview ? styles.activeTab : ""}`}
            aria-current={isPreview ? "page" : undefined}
          >
            Formal Quotation
          </Link>
        </div>
      )}
    </nav>
  );
}
