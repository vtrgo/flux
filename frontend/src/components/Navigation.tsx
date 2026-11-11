"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../contexts/AuthContext';
import styles from './Navigation.module.css';

export function Navigation() {
  const pathname = usePathname();
  const { isAdmin } = useAuth();

  const getClassName = (path: string) => {
    if (path === "/quality") {
      return (pathname === "/quality" || pathname === "/ncrs" || pathname === "/rework")
        ? "vtr-btn vtr-btn-active"
        : "vtr-btn";
    }
    return pathname === path ? "vtr-btn vtr-btn-active" : "vtr-btn";
  };

  return (
    <div className={styles.navContainer}>
      <Link href="/" className={getClassName("/")}>Dashboard</Link>
      <Link 
        href="/reports" 
        className={getClassName("/reports")}
      >
        Weekly Report
      </Link>
      <Link 
        href="/timesheet" 
        className={getClassName("/timesheet")}
      >
        Timesheet
      </Link>
      <Link 
        href="/quality" 
        className={getClassName("/quality")}
      >
        Quality / PM Hub
      </Link>

      {isAdmin && (
        <Link href="/admin" className={pathname === "/admin" ? "vtr-btn vtr-btn-secondary vtr-btn-active" : "vtr-btn vtr-btn-secondary"}>
          System Admin
        </Link>
      )}
    </div>
  );
}
