import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';
import { OnboardingCarousel } from './OnboardingCarousel';

describe('OnboardingCarousel', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('renders the first slide on initial open', async () => {
    await act(async () => {
      render(<OnboardingCarousel />);
    });

    expect(screen.getByText('Welcome to vtrFlux')).toBeInTheDocument();
    expect(screen.getByText('Orientation')).toBeInTheDocument();
    expect(screen.getByText('Your digital shop floor.')).toBeInTheDocument();
    expect(screen.getByText('1 of 4')).toBeInTheDocument();
    expect(screen.getByTestId('onboarding-next-btn')).toHaveTextContent('Next');
    // On first step, Back button should not be present
    expect(screen.queryByTestId('onboarding-prev-btn')).not.toBeInTheDocument();
  });

  it('navigates forward and backward between slides', async () => {
    await act(async () => {
      render(<OnboardingCarousel />);
    });

    // Advance to step 2
    await act(async () => {
      fireEvent.click(screen.getByTestId('onboarding-next-btn'));
    });

    expect(screen.getByText('Finding Your Work')).toBeInTheDocument();
    expect(screen.getByText('Navigation')).toBeInTheDocument();
    expect(screen.getByText('2 of 4')).toBeInTheDocument();
    expect(screen.getByTestId('onboarding-prev-btn')).toBeInTheDocument();

    // Go back to step 1
    await act(async () => {
      fireEvent.click(screen.getByTestId('onboarding-prev-btn'));
    });

    expect(screen.getByText('Orientation')).toBeInTheDocument();
    expect(screen.getByText('1 of 4')).toBeInTheDocument();
  });

  it('handles keyboard arrow navigation', async () => {
    await act(async () => {
      render(<OnboardingCarousel />);
    });

    expect(screen.getByText('1 of 4')).toBeInTheDocument();

    // Press ArrowRight
    await act(async () => {
      fireEvent.keyDown(window, { key: 'ArrowRight' });
    });

    expect(screen.getByText('2 of 4')).toBeInTheDocument();

    // Press ArrowLeft
    await act(async () => {
      fireEvent.keyDown(window, { key: 'ArrowLeft' });
    });

    expect(screen.getByText('1 of 4')).toBeInTheDocument();
  });

  it('skips the tour and closes when Skip is clicked', async () => {
    const onSkip = vi.fn();
    await act(async () => {
      render(<OnboardingCarousel onSkip={onSkip} />);
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId('onboarding-skip-btn'));
    });

    expect(localStorage.getItem('vtr_flux_tour_completed')).toBe('true');
    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('onboarding-slide-content')).not.toBeInTheDocument();
  });

  it('completes the tour on the final slide', async () => {
    const onComplete = vi.fn();
    await act(async () => {
      render(<OnboardingCarousel onComplete={onComplete} />);
    });

    // Click Next 3 times to get to slide 4 of 4
    for (let i = 0; i < 3; i++) {
      await act(async () => {
        fireEvent.click(screen.getByTestId('onboarding-next-btn'));
      });
    }

    expect(screen.getByText('4 of 4')).toBeInTheDocument();
    expect(screen.getByTestId('onboarding-next-btn')).toHaveTextContent('Start Working');

    // Click Start Working
    await act(async () => {
      fireEvent.click(screen.getByTestId('onboarding-next-btn'));
    });

    expect(localStorage.getItem('vtr_flux_tour_completed')).toBe('true');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('onboarding-slide-content')).not.toBeInTheDocument();
  });

  it('does not render if tour was already completed in localStorage', async () => {
    localStorage.setItem('vtr_flux_tour_completed', 'true');

    await act(async () => {
      render(<OnboardingCarousel />);
    });

    expect(screen.queryByTestId('onboarding-slide-content')).not.toBeInTheDocument();
  });
});
