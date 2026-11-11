"use client";

import React, { useEffect, useCallback } from 'react';
import { Modal } from './ui/Modal';
import { useOnboardingTour } from '../hooks/useOnboardingTour';
import styles from './OnboardingCarousel.module.css';

interface OnboardingCarouselProps {
  trackId?: string;
  onComplete?: () => void;
  onSkip?: () => void;
}

export const OnboardingCarousel: React.FC<OnboardingCarouselProps> = React.memo(
  function OnboardingCarousel({
    trackId = 'first_run_tour',
    onComplete,
    onSkip,
  }) {
    const {
      isOpen,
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
    } = useOnboardingTour(trackId);

    const handleSkip = useCallback(() => {
      skipTour();
      if (onSkip) onSkip();
    }, [skipTour, onSkip]);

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
          <button
            type="button"
            className="vtr-btn vtr-btn-secondary"
            onClick={handleSkip}
            style={{ fontSize: '0.82rem', padding: '0.35rem 0.8rem', opacity: 0.8 }}
            data-testid="onboarding-skip-btn"
          >
            Skip
          </button>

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

    return (
      <Modal
        isOpen={isOpen}
        onClose={handleSkip}
        title={trackTitle}
        subtitle={currentStep.title !== trackTitle ? currentStep.title : undefined}
        size="md"
        footer={footer}
      >
        <div data-testid="onboarding-slide-content">
          {currentStep.badge && (
            <div className={styles.badge}>{currentStep.badge}</div>
          )}

          {currentStep.headline && (
            <div className={styles.headline}>{currentStep.headline}</div>
          )}

          <p className={styles.message}>{currentStep.message}</p>

          {currentStep.action_hint && (
            <div className={styles.hintBox}>
              <span className={styles.hintIcon} role="img" aria-label="Tip">💡</span>
              <span className={styles.hintText}>{currentStep.action_hint}</span>
            </div>
          )}
        </div>
      </Modal>
    );
  }
);
