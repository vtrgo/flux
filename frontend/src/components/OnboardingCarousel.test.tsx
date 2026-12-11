import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';
import { OnboardingCarousel } from './OnboardingCarousel';

let mockAuthUser: { username: string; first_name?: string } = { username: 'jdoe', first_name: 'John' };

vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({ user: mockAuthUser }),
}));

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
      tom_first_run_tour: {
        id: 'tom_first_run_tour',
        title: 'Welcome to vtrFlux, {USER_NAME}',
        steps: [
          {
            id: 'welcome',
            badge: 'Command Hub',
            title: 'Welcome to vtrFlux, {USER_NAME}',
            headline: 'One screen to run VTR Feeder Solutions.',
            message: 'Bring customer quotes, live test runs, and machine performance together.',
            action_hint: 'Click Next to see how sales and shop-floor data connect.',
          },
          {
            id: 'step_2',
            badge: 'Sales & Pipeline',
            title: 'Turn Quotes Into Proof',
            headline: 'See open opportunities alongside real feeder performance.',
            message: 'Check active customer quotes and pull live test-cell results.',
          },
          {
            id: 'step_3',
            badge: 'Delivery & Time',
            title: 'Track Build Progress',
            headline: 'Keep engineering hours and shop-floor milestones aligned.',
            message: 'Follow active builds from initial test run to final shipment.',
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
    mockAuthUser = { username: 'jdoe', first_name: 'John' };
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

  it('locks down skip/close and personalizes Card 1 for Tom on first login', async () => {
    mockAuthUser = { username: 'tom' };

    await act(async () => {
      render(<OnboardingCarousel />);
    });

    // Personalized capitalized title & Card 1 content
    expect(screen.getByText('Welcome to vtrFlux, Tom')).toBeInTheDocument();
    expect(screen.getByText('Command Hub')).toBeInTheDocument();
    expect(screen.getByText('One screen to run VTR Feeder Solutions.')).toBeInTheDocument();
    expect(screen.getByText('1 of 3')).toBeInTheDocument();

    // Skip and close buttons must not exist on Tom's first login
    expect(screen.queryByTestId('onboarding-skip-btn')).not.toBeInTheDocument();
    expect(screen.queryByTestId('modal-close-btn')).not.toBeInTheDocument();

    // Escape key and backdrop click must not dismiss
    await act(async () => {
      fireEvent.keyDown(document, { key: 'Escape' });
      fireEvent.click(screen.getByTestId('modal-backdrop'));
    });
    expect(screen.getByTestId('onboarding-slide-content')).toBeInTheDocument();

    // Advance through all 3 steps and complete
    await act(async () => {
      fireEvent.click(screen.getByTestId('onboarding-next-btn'));
    });
    expect(screen.getByText('Turn Quotes Into Proof')).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByTestId('onboarding-next-btn'));
    });
    expect(screen.getByText('Track Build Progress')).toBeInTheDocument();
    expect(screen.getByTestId('onboarding-next-btn')).toHaveTextContent('Start Working');

    await act(async () => {
      fireEvent.click(screen.getByTestId('onboarding-next-btn'));
    });
    expect(localStorage.getItem('vtr_flux_tour_completed_tom')).toBe('true');
    expect(screen.queryByTestId('onboarding-slide-content')).not.toBeInTheDocument();
  });
});
