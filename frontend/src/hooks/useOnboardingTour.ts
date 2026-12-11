"use client";

import { useState, useEffect, useCallback } from 'react';
import type { TrainingScript, TrainingStep, TrainingTrack } from '../types/training';
import rawTrainingData from '../content/training_script.json';

const DEFAULT_STORAGE_KEY = 'vtr_flux_tour_completed';

const trainingData = rawTrainingData as unknown as TrainingScript;

export function openOnboardingTour(trackId: string = 'first_run_tour') {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('vtr:reopen-tour', { detail: { trackId } }));
  }
}

export function useOnboardingTour(
  trackId: string = 'first_run_tour',
  storageKey: string = DEFAULT_STORAGE_KEY,
  mandatory: boolean = false
) {
  const [isOpen, setIsOpen] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [hasCompletedBefore, setHasCompletedBefore] = useState(false);

  const track: TrainingTrack | undefined = trainingData.tracks?.[trackId];
  const steps: TrainingStep[] = track?.steps || [];
  const totalSteps = steps.length;
  const currentStep = steps[currentStepIndex] || null;

  // On client mount, check localStorage (ignored when mandatory is true)
  useEffect(() => {
    try {
      if (mandatory) {
        setHasCompletedBefore(false);
        if (totalSteps > 0) {
          setIsOpen(true);
        }
      } else {
        const hasCompleted = Boolean(localStorage.getItem(storageKey));
        setHasCompletedBefore(hasCompleted);
        if (!hasCompleted && totalSteps > 0) {
          setIsOpen(true);
        }
      }
    } catch {
      // LocalStorage access may be restricted in some environments
    } finally {
      setIsReady(true);
    }
  }, [totalSteps, storageKey, mandatory]);

  // Listen for programmatic replay events
  useEffect(() => {
    const handleReopen = (e: Event) => {
      const customEvent = e as CustomEvent<{ trackId?: string }>;
      if (!customEvent.detail?.trackId || customEvent.detail.trackId === trackId) {
        setCurrentStepIndex(0);
        setIsOpen(true);
      }
    };
    window.addEventListener('vtr:reopen-tour', handleReopen);
    return () => window.removeEventListener('vtr:reopen-tour', handleReopen);
  }, [trackId]);

  const completeTour = useCallback(() => {
    if (!mandatory) {
      try {
        localStorage.setItem(storageKey, 'true');
      } catch {
        // Ignore storage errors
      }
      setHasCompletedBefore(true);
    }
    setIsOpen(false);
  }, [storageKey, mandatory]);

  const skipTour = useCallback(() => {
    if (mandatory) return;
    try {
      localStorage.setItem(storageKey, 'true');
    } catch {
      // Ignore storage errors
    }
    setHasCompletedBefore(true);
    setIsOpen(false);
  }, [storageKey, mandatory]);

  const restartTour = useCallback(() => {
    setCurrentStepIndex(0);
    setIsOpen(true);
  }, []);

  const nextStep = useCallback(() => {
    if (currentStepIndex < totalSteps - 1) {
      setCurrentStepIndex((prev) => prev + 1);
    } else {
      completeTour();
    }
  }, [currentStepIndex, totalSteps, completeTour]);

  const prevStep = useCallback(() => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex((prev) => prev - 1);
    }
  }, [currentStepIndex]);

  const goToStep = useCallback((index: number) => {
    if (index >= 0 && index < totalSteps) {
      setCurrentStepIndex(index);
    }
  }, [totalSteps]);

  return {
    isOpen,
    isReady,
    hasCompletedBefore,
    trackTitle: track?.title || 'Tour',
    currentStepIndex,
    totalSteps,
    currentStep,
    isFirstStep: currentStepIndex === 0,
    isLastStep: currentStepIndex === totalSteps - 1,
    nextStep,
    prevStep,
    goToStep,
    skipTour,
    completeTour,
    restartTour,
  };
}
