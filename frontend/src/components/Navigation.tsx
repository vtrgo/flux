"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './Navigation.module.css';
import { useAuth } from '../contexts/AuthContext';
import { canAccessSales } from '../lib/permissions';

export function Navigation() {
  const pathname = usePathname();
  const { user } = useAuth();
  const showSales = canAccessSales(user);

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
        href="/timesheet" 
        className={getClassName("/timesheet")}
      >
        Time Tracking
      </Link>
      <Link 
        href="/quality" 
        className={getClassName("/quality")}
      >
        Quality Hub
      </Link>
      {showSales && (
        <Link 
          href="/sales" 
          className={getClassName("/sales")}
        >
          Sales
        </Link>
      )}
    </div>
  );
}
