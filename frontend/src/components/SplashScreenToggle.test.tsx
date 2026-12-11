import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';
import { SplashScreenToggle } from './SplashScreenToggle';
import { fetchApi } from '../lib/api';

let mockIsAdmin = true;

vi.mock('../lib/api', () => ({
  fetchApi: vi.fn(),
}));

vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({ isAdmin: mockIsAdmin }),
}));

vi.mock('./SSEProvider', () => ({
  useSSE: vi.fn(),
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('SplashScreenToggle Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsAdmin = true;
  });

  it('loads current setting and toggles splash screen state for admin', async () => {
    vi.mocked(fetchApi)
      .mockResolvedValueOnce({ enabled: true })
      .mockResolvedValueOnce({ enabled: false });

    await act(async () => {
      render(<SplashScreenToggle />);
    });

    const toggle = screen.getByRole('switch', { name: /Toggle 3D Flux Capacitor Loading Screen/i });
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(toggle).not.toBeDisabled();

    await act(async () => {
      fireEvent.click(toggle);
    });

    expect(fetchApi).toHaveBeenCalledWith('system/splash-screen', expect.objectContaining({
      method: 'PUT',
      body: JSON.stringify({ enabled: false }),
    }));
    expect(toggle).toHaveAttribute('aria-checked', 'false');
  });

  it('disables the toggle for non-admin users', async () => {
    mockIsAdmin = false;
    vi.mocked(fetchApi).mockResolvedValueOnce({ enabled: true });

    await act(async () => {
      render(<SplashScreenToggle />);
    });

    const toggle = screen.getByRole('switch', { name: /Toggle 3D Flux Capacitor Loading Screen/i });
    expect(toggle).toBeDisabled();
  });
});
