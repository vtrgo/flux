import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';
import { OnboardingCarousel } from './OnboardingCarousel';

vi.mock('../content/training_script.json', () => ({
  default: {
    version: '1.0',
    tracks: {
      first_run_tour: {
        id: 'first_run_tour',
        title: 'Welcome Tour',
        steps: [
          {
            id: 'step-1',
            badge: 'Orientation',
            title: 'Welcome Tour',
            headline: 'Intro Headline',
            message: 'Intro Message',
            action_hint: 'Intro Tip',
          },
          {
            id: 'step-2',
            badge: 'Navigation',
            title: 'Nav Title',
            headline: 'Nav Headline',
            message: 'Nav Message',
            action_hint: 'Nav Tip',
          },
          {
            id: 'step-3',
            badge: 'Time Entry',
            title: 'Time Title',
            headline: 'Time Headline',
            message: 'Time Message',
          },
          {
            id: 'step-4',
            badge: 'Quality',
            title: 'Quality Title',
            headline: 'Quality Headline',
            message: 'Quality Message',
          },
        ],
      },
    },
  },
}));

describe('OnboardingCarousel', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('renders the first slide on initial open', async () => {
    await act(async () => {
      render(<OnboardingCarousel />);
    });

    expect(screen.getByText('Welcome Tour')).toBeInTheDocument();
    expect(screen.getByText('Orientation')).toBeInTheDocument();
    expect(screen.getByText('Intro Headline')).toBeInTheDocument();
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

    expect(screen.getByText('Nav Title')).toBeInTheDocument();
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
