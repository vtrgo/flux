import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import React from 'react';
import { FluxCapacitorSplash } from './FluxCapacitorSplash';

vi.mock('./SSEProvider', () => ({
  useSSE: vi.fn(),
  useSSEConnectionStatus: vi.fn().mockReturnValue(true),
}));

describe('FluxCapacitorSplash Component', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders the vtrFlux logo and flux capacitor animation without status text or skip button', () => {
    render(<FluxCapacitorSplash onComplete={vi.fn()} />);

    expect(screen.getByTestId('flux-capacitor-splash')).toBeInTheDocument();
    expect(screen.getByAltText('VTR Monogram')).toBeInTheDocument();
    expect(screen.getByText('vtr')).toBeInTheDocument();
    expect(screen.getByText('Flux')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByText(/Initializing Flux Capacitor/i)).not.toBeInTheDocument();
  });

  it('plays slow 7-second rotational phase, 3-second front-facing settling phase, then calls onComplete', () => {
    const onComplete = vi.fn();
    render(<FluxCapacitorSplash onComplete={onComplete} />);

    const splash = screen.getByTestId('flux-capacitor-splash');
    expect(splash).toHaveAttribute('data-phase', 'spinning');
    expect(onComplete).not.toHaveBeenCalled();

    // Advance 7000ms -> enters front-facing settling phase
    act(() => {
      vi.advanceTimersByTime(7000);
    });
    expect(splash).toHaveAttribute('data-phase', 'settled');
    expect(onComplete).not.toHaveBeenCalled();

    // Advance 3000ms settling -> enters fading phase
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(splash).toHaveAttribute('data-phase', 'fading');
    expect(onComplete).not.toHaveBeenCalled();

    // Advance 600ms fade -> completes and transitions to login
    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
