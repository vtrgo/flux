import React from 'react';
import { GlobalHeader } from "../../components/GlobalHeader";
import { AuthGuard } from "../../components/AuthGuard";
import { ErrorBoundary } from "../../components/ui/ErrorBoundary";
import { OnboardingCarousel } from "../../components/OnboardingCarousel";

export default function MainLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AuthGuard>
      <GlobalHeader />
      <OnboardingCarousel />
      <ErrorBoundary componentName="Main View">
        {children}
      </ErrorBoundary>
    </AuthGuard>
  );
}
