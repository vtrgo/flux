"use client";

import React, { useEffect, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../../contexts/AuthContext";
import { canAccessSales } from "../../../lib/permissions";
import { SalesNav } from "../../../components/sales/SalesNav";

export default function SalesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const authorized = canAccessSales(user);

  useEffect(() => {
    if (!loading && user && !authorized) {
      router.replace("/");
    }
  }, [user, loading, authorized, router]);

  if (loading) {
    return null;
  }

  if (!authorized) {
    return (
      <main style={{ padding: "3rem", textAlign: "center", fontFamily: "var(--font-mono)" }}>
        <h2 style={{ color: "var(--accent-red, #ff4d4d)" }}>403 Forbidden</h2>
        <p style={{ color: "var(--text-secondary)", marginTop: "1rem" }}>
          Sales, Admin, or authorized user privileges are required to access this portal.
        </p>
      </main>
    );
  }

  return (
    <>
      <Suspense fallback={null}>
        <SalesNav />
      </Suspense>
      {children}
    </>
  );
}
