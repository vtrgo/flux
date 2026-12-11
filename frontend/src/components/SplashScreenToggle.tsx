'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { fetchApi } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { useSSE } from './SSEProvider';
import { toast } from 'sonner';

interface SplashScreenSettingResponse {
  enabled: boolean;
}

/**
 * Admin toggle control for enabling or disabling the 3D Flux Capacitor
 * loading screen shown prior to login.
 */
export const SplashScreenToggle = () => {
  const { isAdmin } = useAuth();
  const [enabled, setEnabled] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    fetchApi<SplashScreenSettingResponse>('system/splash-screen')
      .then((data) => {
        if (active && typeof data?.enabled === 'boolean') {
          setEnabled(data.enabled);
        }
      })
      .catch((err) => {
        console.error('Failed to load splash screen setting:', err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useSSE('splash_screen_updated', (payload: unknown) => {
    const data = payload as SplashScreenSettingResponse | undefined;
    if (typeof data?.enabled === 'boolean') {
      setEnabled(data.enabled);
    }
  });

  const handleToggle = useCallback(async () => {
    if (!isAdmin || saving) return;
    const nextValue = !enabled;
    setEnabled(nextValue);
    setSaving(true);
    try {
      const updated = await fetchApi<SplashScreenSettingResponse>('system/splash-screen', {
        method: 'PUT',
        body: JSON.stringify({ enabled: nextValue }),
      });
      setEnabled(updated.enabled);
      toast.success(
        updated.enabled
          ? '3D Flux Capacitor splash screen enabled'
          : '3D Flux Capacitor splash screen disabled'
      );
    } catch (err: unknown) {
      setEnabled(!nextValue);
      const msg = err instanceof Error ? err.message : 'Failed to update splash screen setting';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }, [enabled, isAdmin, saving]);

  if (loading) {
    return (
      <div style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>
        Loading splash screen configuration...
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1.5rem', flexWrap: 'wrap' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
        <span style={{ fontWeight: 600, fontFamily: 'var(--font-mono)', color: 'var(--vtr-theme-text, #fff)' }}>
          3D Flux Capacitor Loading Screen
        </span>
        <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
          {enabled
            ? 'Enabled — displays the 3D rotational intro before the login prompt.'
            : 'Disabled — users proceed directly to the login prompt.'}
        </span>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label="Toggle 3D Flux Capacitor Loading Screen"
        disabled={!isAdmin || saving}
        onClick={handleToggle}
        style={{
          position: 'relative',
          width: '52px',
          height: '28px',
          borderRadius: '999px',
          border: '1px solid var(--border-default, #444)',
          background: enabled ? 'var(--vtr-theme-primary, #00e5ff)' : 'rgba(255, 255, 255, 0.1)',
          cursor: !isAdmin || saving ? 'not-allowed' : 'pointer',
          opacity: !isAdmin || saving ? 0.6 : 1,
          transition: 'background 0.2s ease',
          padding: 0,
          flexShrink: 0,
        }}
      >
        <span
          style={{
            position: 'absolute',
            top: '3px',
            left: enabled ? '26px' : '3px',
            width: '20px',
            height: '20px',
            borderRadius: '50%',
            background: '#ffffff',
            boxShadow: '0 1px 4px rgba(0, 0, 0, 0.4)',
            transition: 'left 0.2s ease',
          }}
        />
      </button>
    </div>
  );
};
