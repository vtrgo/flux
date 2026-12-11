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
            transition_label: 'Start Working',
          },
          {
            id: 'showcase_marketing_cv',
            badge: 'Showcase • 8081',
            title: 'VTR Marketing & Computer Vision',
            headline: 'Interactive computer vision showcase.',
            message: 'Explore port 8081.',
            showcase_port: 8081,
            transition_label: 'Next',
          },
          {
            id: 'showcase_scad',
            badge: 'Showcase • 8082',
            title: 'VTR SCAD (track-gen & putt)',
            headline: 'Procedural CAD tooling.',
            message: 'Explore port 8082.',
            showcase_port: 8082,
            transition_label: 'Next',
          },
          {
            id: 'showcase_voxel',
            badge: 'Showcase • 8083',
            title: 'Voxel 3D CAD & Orientation',
            headline: 'Volumetric voxelization.',
            message: 'Explore port 8083.',
            showcase_port: 8083,
            transition_label: 'Enter vtrFlux',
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

  it('runs mandatory two-phase tour and upper-left multi-port showcase for Tom on every login', async () => {
    mockAuthUser = { username: 'tom' };
    // Even if localStorage has a completion flag, Tom's tour is mandatory every time
    localStorage.setItem('vtr_flux_tour_completed_tom', 'true');

    await act(async () => {
      render(<OnboardingCarousel />);
    });

    // Personalized capitalized title & Card 1 content
    expect(screen.getByText('Welcome to vtrFlux, Tom')).toBeInTheDocument();
    expect(screen.getByText('Command Hub')).toBeInTheDocument();
    expect(screen.getByText('1 of 6')).toBeInTheDocument();

    // Skip and close buttons must not exist for Tom
    expect(screen.queryByTestId('onboarding-skip-btn')).not.toBeInTheDocument();
    expect(screen.queryByTestId('modal-close-btn')).not.toBeInTheDocument();

    // Escape key and backdrop click must not dismiss
    await act(async () => {
      fireEvent.keyDown(document, { key: 'Escape' });
      fireEvent.click(screen.getByTestId('modal-backdrop'));
    });
    expect(screen.getByTestId('onboarding-slide-content')).toBeInTheDocument();

    // Advance to Card 2 -> Card 3 (Start Working)
    await act(async () => {
      fireEvent.click(screen.getByTestId('onboarding-next-btn'));
    });
    expect(screen.getByText('Turn Quotes Into Proof')).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByTestId('onboarding-next-btn'));
    });
    expect(screen.getByText('Track Build Progress')).toBeInTheDocument();
    expect(screen.getByTestId('onboarding-next-btn')).toHaveTextContent('Start Working');

    // Click Start Working -> transitions to upper-left docked showcase on port 8081
    await act(async () => {
      fireEvent.click(screen.getByTestId('onboarding-next-btn'));
    });
    expect(screen.getByTestId('docked-tour-dialog')).toBeInTheDocument();
    expect(screen.getByText('VTR Marketing & Computer Vision')).toBeInTheDocument();
    expect(screen.getByText(':8081')).toBeInTheDocument();
    expect(screen.getByTestId('showcase-iframe')).toHaveAttribute('src', expect.stringContaining(':8081'));
    expect(screen.getByText('4 of 6')).toBeInTheDocument();

    // Click Next -> port 8082 (scad)
    await act(async () => {
      fireEvent.click(screen.getByTestId('onboarding-next-btn'));
    });
    expect(screen.getByText('VTR SCAD (track-gen & putt)')).toBeInTheDocument();
    expect(screen.getByText(':8082')).toBeInTheDocument();
    expect(screen.getByTestId('showcase-iframe')).toHaveAttribute('src', expect.stringContaining(':8082'));
    expect(screen.getByText('5 of 6')).toBeInTheDocument();

    // Click Next -> port 8083 (voxel)
    await act(async () => {
      fireEvent.click(screen.getByTestId('onboarding-next-btn'));
    });
    expect(screen.getByText('Voxel 3D CAD & Orientation')).toBeInTheDocument();
    expect(screen.getByText(':8083')).toBeInTheDocument();
    expect(screen.getByTestId('showcase-iframe')).toHaveAttribute('src', expect.stringContaining(':8083'));
    expect(screen.getByText('6 of 6')).toBeInTheDocument();
    expect(screen.getByTestId('onboarding-next-btn')).toHaveTextContent('Enter vtrFlux');

    // Click Enter vtrFlux -> closes tour for current session
    await act(async () => {
      fireEvent.click(screen.getByTestId('onboarding-next-btn'));
    });
    expect(screen.queryByTestId('docked-tour-dialog')).not.toBeInTheDocument();
    expect(screen.queryByTestId('showcase-stage')).not.toBeInTheDocument();
  });
});
