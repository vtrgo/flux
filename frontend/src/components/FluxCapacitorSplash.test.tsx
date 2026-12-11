import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';
import { FluxCapacitorSplash } from './FluxCapacitorSplash';

describe('FluxCapacitorSplash Component', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('plays 3-second rotational phase, front-facing settling phase, then calls onComplete', () => {
    const onComplete = vi.fn();
    render(<FluxCapacitorSplash onComplete={onComplete} />);

    const splash = screen.getByTestId('flux-capacitor-splash');
    expect(splash).toHaveAttribute('data-phase', 'spinning');
    expect(screen.getByText(/Initializing Flux Capacitor/i)).toBeInTheDocument();
    expect(onComplete).not.toHaveBeenCalled();

    // Advance 3000ms -> enters front-facing settling phase
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(splash).toHaveAttribute('data-phase', 'settled');
    expect(screen.getByText(/Core Stabilized/i)).toBeInTheDocument();
    expect(onComplete).not.toHaveBeenCalled();

    // Advance 1200ms settling -> enters fading phase
    act(() => {
      vi.advanceTimersByTime(1200);
    });
    expect(splash).toHaveAttribute('data-phase', 'fading');

    // Advance 400ms fade -> completes and transitions to login
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('allows skipping the intro animation early', () => {
    const onComplete = vi.fn();
    render(<FluxCapacitorSplash onComplete={onComplete} />);

    const skipBtn = screen.getByRole('button', { name: /Skip Intro/i });
    fireEvent.click(skipBtn);

    expect(screen.getByTestId('flux-capacitor-splash')).toHaveAttribute('data-phase', 'fading');

    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
