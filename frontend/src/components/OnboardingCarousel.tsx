"use client";

import React, { useEffect, useCallback, useMemo } from 'react';
import { Modal } from './ui/Modal';
import { useOnboardingTour } from '../hooks/useOnboardingTour';
import { useAuth } from '../contexts/AuthContext';
import styles from './OnboardingCarousel.module.css';

interface OnboardingCarouselProps {
  trackId?: string;
  onComplete?: () => void;
  onSkip?: () => void;
}

const noop = () => {};

function formatUserDisplayName(firstName?: string, username?: string): string {
  const raw = (firstName || username || 'User').trim();
  if (!raw) return 'User';
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export const OnboardingCarousel: React.FC<OnboardingCarouselProps> = React.memo(
  function OnboardingCarousel({
    trackId,
    onComplete,
    onSkip,
  }) {
    const { user } = useAuth();
    const isTom = user?.username?.toLowerCase() === 'tom';
    const effectiveTrackId = trackId || (isTom ? 'tom_first_run_tour' : 'first_run_tour');
    const storageKey = isTom ? 'vtr_flux_tour_completed_tom' : 'vtr_flux_tour_completed';
    const displayName = useMemo(
      () => formatUserDisplayName(user?.first_name, user?.username),
      [user?.first_name, user?.username]
    );

    const formatTokens = useCallback(
      (text?: string) => (text ? text.replace(/\{USER_NAME\}/g, displayName) : text),
      [displayName]
    );

    const {
      isOpen,
      hasCompletedBefore,
      trackTitle,
      currentStepIndex,
      totalSteps,
      currentStep,
      isFirstStep,
      isLastStep,
      nextStep,
      prevStep,
      goToStep,
      skipTour,
      completeTour,
    } = useOnboardingTour(effectiveTrackId, storageKey);

    const isStrictFirstRun = isTom && !hasCompletedBefore;

    const handleSkip = useCallback(() => {
      if (isStrictFirstRun) return;
      skipTour();
      if (onSkip) onSkip();
    }, [isStrictFirstRun, skipTour, onSkip]);

    const handleNext = useCallback(() => {
      if (isLastStep) {
        completeTour();
        if (onComplete) onComplete();
      } else {
        nextStep();
      }
    }, [isLastStep, completeTour, nextStep, onComplete]);

    // Handle left/right arrow keys
    useEffect(() => {
      if (!isOpen) return;

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'ArrowRight') {
          handleNext();
        } else if (e.key === 'ArrowLeft') {
          prevStep();
        }
      };

      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, handleNext, prevStep]);

    if (!isOpen || !currentStep) return null;

    const footer = (
      <div className={styles.footerBar}>
        <div className={styles.progressArea}>
          <div className={styles.dots} role="tablist" aria-label="Tour progress">
            {Array.from({ length: totalSteps }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                className={`${styles.dot} ${idx === currentStepIndex ? styles.dotActive : ''}`}
                onClick={() => goToStep(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                title={`Slide ${idx + 1}`}
              />
            ))}
          </div>
          <span className={styles.counter}>
            {currentStepIndex + 1} of {totalSteps}
          </span>
        </div>

        <div className={styles.buttonGroup}>
          {!isStrictFirstRun && (
            <button
              type="button"
              className="vtr-btn vtr-btn-secondary"
              onClick={handleSkip}
              style={{ fontSize: '0.82rem', padding: '0.35rem 0.8rem', opacity: 0.8 }}
              data-testid="onboarding-skip-btn"
            >
              Skip
            </button>
          )}

          {!isFirstStep && (
            <button
              type="button"
              className="vtr-btn vtr-btn-secondary"
              onClick={prevStep}
              style={{ fontSize: '0.82rem', padding: '0.35rem 0.85rem' }}
              data-testid="onboarding-prev-btn"
            >
              Back
            </button>
          )}

          <button
            type="button"
            className="vtr-btn vtr-btn-primary"
            onClick={handleNext}
            style={{ fontSize: '0.82rem', padding: '0.35rem 1rem' }}
            data-testid="onboarding-next-btn"
          >
            {isLastStep ? 'Start Working' : 'Next'}
          </button>
        </div>
      </div>
    );

    const resolvedTrackTitle = formatTokens(trackTitle) || trackTitle;
    const resolvedStepTitle = formatTokens(currentStep.title) || currentStep.title;

    return (
      <Modal
        isOpen={isOpen}
        onClose={isStrictFirstRun ? noop : handleSkip}
        dismissible={!isStrictFirstRun}
        closeOnBackdropClick={!isStrictFirstRun}
        title={resolvedTrackTitle}
        subtitle={resolvedStepTitle !== resolvedTrackTitle ? resolvedStepTitle : undefined}
        size="md"
        footer={footer}
      >
        <div data-testid="onboarding-slide-content">
          {currentStep.badge && (
            <div className={styles.badge}>{currentStep.badge}</div>
          )}

          {currentStep.headline && (
            <div className={styles.headline}>{formatTokens(currentStep.headline)}</div>
          )}

          <p className={styles.message}>{formatTokens(currentStep.message)}</p>

          {currentStep.action_hint && (
            <div className={styles.hintBox}>
              <span className={styles.hintIcon} role="img" aria-label="Tip">💡</span>
              <span className={styles.hintText}>{formatTokens(currentStep.action_hint)}</span>
            </div>
          )}
        </div>
      </Modal>
    );
  }
);
