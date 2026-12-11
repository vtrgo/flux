"use client";

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'sonner';
import { SettingsIcon } from './ui/Icons';
import { openOnboardingTour } from '../hooks/useOnboardingTour';

export function UserMenu() {
  const { user, logout, loading } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await logout();
      toast.success("Logged out successfully");
      router.replace('/login');
    } catch (e) {
      console.error(e);
      toast.error("Error logging out");
    }
  };

  if (loading) {
    return (
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
        ...
      </div>
    );
  }

  if (!user) {
    return (
      <button 
        onClick={() => router.push('/login')} 
        className="vtr-btn" 
        style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }}
      >
        Sign In
      </button>
    );
  }

  const roleLabel = user.role ? user.role.toUpperCase() : 'USER';
  const deptLabel = user.department ? user.department.toUpperCase() : null;
  const userDisplayName = user.first_name
    ? (user.email ? `${user.first_name} (${user.email})` : `${user.first_name} (${user.username})`)
    : (user.email || user.username);

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.15rem' }}>
        <button
          onClick={() => router.push('/profile')}
          style={{
            background: 'none',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
            fontFamily: 'var(--font-mono)', 
            fontSize: '0.85rem', 
            fontWeight: 600,
            color: 'var(--vtr-theme-primary, var(--accent-cyan))',
            textAlign: 'right',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.25rem'
          }}
          title="Manage profile and change password"
        >
          {userDisplayName}
          <SettingsIcon size={13} style={{ opacity: 0.8 }} />
        </button>
        <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
          {deptLabel && (
            <span style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.65rem',
              color: 'var(--text-secondary)',
              background: 'rgba(255, 255, 255, 0.05)',
              padding: '0.1rem 0.35rem',
              borderRadius: '2px',
              border: '1px solid var(--vtr-card-border, #333)'
            }}>
              {deptLabel}
            </span>
          )}
          {user.role === 'admin' ? (
            <Link
              href="/admin"
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.65rem',
                fontWeight: 600,
                color: 'var(--accent-amber, #ffb000)',
                background: 'rgba(255, 176, 0, 0.1)',
                padding: '0.1rem 0.35rem',
                borderRadius: '2px',
                border: '1px solid rgba(255, 176, 0, 0.3)',
                textDecoration: 'none',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                transition: 'all 0.15s ease',
              }}
              title="System Administration"
            >
              {roleLabel}
            </Link>
          ) : (
            <span style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.65rem',
              color: 'var(--text-secondary)',
              background: 'rgba(255, 255, 255, 0.05)',
              padding: '0.1rem 0.35rem',
              borderRadius: '2px',
              border: '1px solid var(--vtr-card-border, #333)'
            }}>
              {roleLabel}
            </span>
          )}
        </div>
      </div>

      <button 
        type="button"
        onClick={() => openOnboardingTour(user.username?.toLowerCase() === 'tom' ? 'tom_first_run_tour' : 'first_run_tour')}
        className="vtr-btn vtr-btn-secondary" 
        style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
        title="Replay Shop Floor Orientation Tour"
        data-testid="replay-tour-btn"
      >
        Tour
      </button>

      <button 
        onClick={handleLogout} 
        className="vtr-btn vtr-btn-secondary" 
        style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
        title="Sign out of vtrFlux"
      >
        Logout
      </button>
    </div>
  );
}
