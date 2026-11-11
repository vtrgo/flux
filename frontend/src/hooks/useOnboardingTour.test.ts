import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useOnboardingTour, openOnboardingTour } from './useOnboardingTour';

describe('useOnboardingTour', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('initializes and auto-opens when tour has not been completed', () => {
    const { result } = renderHook(() => useOnboardingTour('first_run_tour'));

    expect(result.current.isReady).toBe(true);
    expect(result.current.isOpen).toBe(true);
    expect(result.current.currentStepIndex).toBe(0);
    expect(result.current.totalSteps).toBe(4);
    expect(result.current.currentStep?.id).toBe('welcome');
    expect(result.current.isFirstStep).toBe(true);
    expect(result.current.isLastStep).toBe(false);
  });

  it('does not auto-open when tour is already marked completed in localStorage', () => {
    localStorage.setItem('vtr_flux_tour_completed', 'true');

    const { result } = renderHook(() => useOnboardingTour('first_run_tour'));

    expect(result.current.isReady).toBe(true);
    expect(result.current.isOpen).toBe(false);
  });

  it('navigates through steps with nextStep and prevStep', () => {
    const { result } = renderHook(() => useOnboardingTour('first_run_tour'));

    expect(result.current.currentStepIndex).toBe(0);

    act(() => {
      result.current.nextStep();
    });

    expect(result.current.currentStepIndex).toBe(1);
    expect(result.current.currentStep?.id).toBe('departments');
    expect(result.current.isFirstStep).toBe(false);

    act(() => {
      result.current.prevStep();
    });

    expect(result.current.currentStepIndex).toBe(0);
    expect(result.current.isFirstStep).toBe(true);
  });

  it('skips the tour, closes modal, and marks localStorage completed', () => {
    const { result } = renderHook(() => useOnboardingTour('first_run_tour'));

    expect(result.current.isOpen).toBe(true);

    act(() => {
      result.current.skipTour();
    });

    expect(result.current.isOpen).toBe(false);
    expect(localStorage.getItem('vtr_flux_tour_completed')).toBe('true');
  });

  it('completes the tour on final nextStep', () => {
    const { result } = renderHook(() => useOnboardingTour('first_run_tour'));

    // Advance to last step
    act(() => {
      result.current.goToStep(result.current.totalSteps - 1);
    });

    expect(result.current.isLastStep).toBe(true);

    act(() => {
      result.current.nextStep();
    });

    expect(result.current.isOpen).toBe(false);
    expect(localStorage.getItem('vtr_flux_tour_completed')).toBe('true');
  });

  it('restarts the tour on demand', () => {
    localStorage.setItem('vtr_flux_tour_completed', 'true');

    const { result } = renderHook(() => useOnboardingTour('first_run_tour'));
    expect(result.current.isOpen).toBe(false);

    act(() => {
      result.current.restartTour();
    });

    expect(result.current.isOpen).toBe(true);
    expect(result.current.currentStepIndex).toBe(0);
  });

  it('reopens the tour via openOnboardingTour helper', () => {
    localStorage.setItem('vtr_flux_tour_completed', 'true');

    const { result } = renderHook(() => useOnboardingTour('first_run_tour'));
    expect(result.current.isOpen).toBe(false);

    act(() => {
      openOnboardingTour('first_run_tour');
    });

    expect(result.current.isOpen).toBe(true);
    expect(result.current.currentStepIndex).toBe(0);
  });
});
