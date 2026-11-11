"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./QualityNav.module.css";

interface QualityNavProps {
  current?: "issues" | "ncrs" | "rework";
}

export const QualityNav: React.FC<QualityNavProps> = ({ current }) => {
  const pathname = usePathname();

  const isIssuesActive = current ? current === "issues" : pathname === "/quality";
  const isNcrsActive = current ? current === "ncrs" : pathname === "/ncrs";
  const isReworkActive = current ? current === "rework" : pathname === "/rework";

  return (
    <nav className={`${styles.navBar} no-print`} aria-label="Quality and Resolution Navigation">
      <div className={styles.tabGroup}>
        <Link
          href="/quality"
          className={`${styles.tab} ${isIssuesActive ? styles.activeTab : ""}`}
          aria-current={isIssuesActive ? "page" : undefined}
        >
          Quality Issues
        </Link>
        <Link
          href="/ncrs"
          className={`${styles.tab} ${isNcrsActive ? styles.activeTab : ""}`}
          aria-current={isNcrsActive ? "page" : undefined}
        >
          NCR Tracker
        </Link>
        <Link
          href="/rework"
          className={`${styles.tab} ${isReworkActive ? styles.activeTab : ""}`}
          aria-current={isReworkActive ? "page" : undefined}
        >
          Rework Operations
        </Link>
      </div>
    </nav>
  );
};
