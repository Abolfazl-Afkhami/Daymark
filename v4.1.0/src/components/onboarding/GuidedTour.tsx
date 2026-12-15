import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Globe,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '@/application/stores/AppContext';
import type { AppView } from '@/application/stores/AppContext';
import { LANGUAGE_OPTIONS, useI18n } from '@/i18n';
import type { Locale } from '@/i18n';
import { formatDigits } from '@/domain/calendar/format-date';
import { Select } from '@/components/ui/Select';
import { cn } from '@/lib/cn';

interface TourStepConfig {
  id: string;
  view?: AppView;
  targetSelector?: string;
  fallbackSelector?: string;
  titleKey: keyof ReturnType<typeof useI18n>['t']['tour'];
  bodyKey: keyof ReturnType<typeof useI18n>['t']['tour'];
  isLanguageStep?: boolean;
}

const TOUR_STEPS: readonly TourStepConfig[] = [
  {
    id: 'welcome-language',
    view: 'today',
    titleKey: 'welcomeTitle',
    bodyKey: 'welcomeBody',
    isLanguageStep: true,
  },
  {
    id: 'sidebar',
    view: 'today',
    targetSelector: '[data-tour="sidebar"]',
    fallbackSelector: '[data-tour="mobile-nav"]',
    titleKey: 'sidebarTitle',
    bodyKey: 'sidebarBody',
  },
  {
    id: 'header',
    view: 'today',
    targetSelector: '[data-tour="header"]',
    titleKey: 'headerTitle',
    bodyKey: 'headerBody',
  },
  {
    id: 'today-workspace',
    view: 'today',
    targetSelector: '[data-tour="today-continuity"]',
    titleKey: 'todayTitle',
    bodyKey: 'todayBody',
  },
  {
    id: 'focus-studio',
    view: 'focus',
    targetSelector: '[data-tour="focus-timer"]',
    titleKey: 'focusTitle',
    bodyKey: 'focusBody',
  },
  {
    id: 'vault-workspace',
    view: 'vault',
    targetSelector: '[data-tour="vault-tabs"]',
    titleKey: 'vaultTitle',
    bodyKey: 'vaultBody',
  },
  {
    id: 'habits-workspace',
    view: 'habits',
    targetSelector: '[data-tour="habits-header"]',
    titleKey: 'habitsTitle',
    bodyKey: 'habitsBody',
  },
  {
    id: 'goals-workspace',
    view: 'goals',
    targetSelector: '[data-tour="goals-header"]',
    titleKey: 'goalsTitle',
    bodyKey: 'goalsBody',
  },
  {
    id: 'analytics-workspace',
    view: 'analytics',
    targetSelector: '[data-tour="analytics-kpis"]',
    titleKey: 'projectsAnalyticsTitle',
    bodyKey: 'projectsAnalyticsBody',
  },
  {
    id: 'settings-workspace',
    view: 'settings',
    targetSelector: '[data-tour="settings-tour-replay"]',
    titleKey: 'settingsTitle',
    bodyKey: 'settingsBody',
  },
];

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

function findVisibleElement(selector?: string, fallbackSelector?: string): HTMLElement | null {
  const candidates = [selector, fallbackSelector].filter(Boolean) as string[];
  for (const sel of candidates) {
    const el = document.querySelector<HTMLElement>(sel);
    if (el) {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        return el;
      }
    }
  }
  return null;
}

/**
 * Interactive 10-step First-Run Guided Tour (Mandatory Refinement #4):
 * - Opens automatically on very first run (onboarding_completed === 0)
 * - Starts with live 4-language selector (cards + custom graphical Select)
 * - Uses MutationObserver + RAF with graceful centered fallback across view transitions
 * - Collision-clamped popover works cleanly in both RTL and LTR
 */
export function GuidedTour() {
  const { isTourOpen, finishTour, navigate, switchLanguage } = useApp();
  const { t, locale } = useI18n();
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<SpotlightRect | null>(null);

  const step = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0]!;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  // Reset step index whenever tour opens
  useEffect(() => {
    if (isTourOpen) {
      setStepIndex(0);
    }
  }, [isTourOpen]);

  // Navigate to the step's view and observe DOM until the target element mounts
  useEffect(() => {
    if (!isTourOpen) return;

    if (step.view) {
      navigate(step.view);
    }

    if (!step.targetSelector) {
      setTargetRect(null);
      return;
    }

    let cancelled = false;
    let rafId = 0;

    const measureTarget = () => {
      if (cancelled) return false;
      const el = findVisibleElement(step.targetSelector, step.fallbackSelector);
      if (!el) return false;

      if (typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      }
      const rect = el.getBoundingClientRect();
      const pad = 8;
      setTargetRect({
        top: Math.max(8, rect.top - pad),
        left: Math.max(8, rect.left - pad),
        width: Math.min(window.innerWidth - 16, rect.width + pad * 2),
        height: Math.min(window.innerHeight - 16, rect.height + pad * 2),
      });
      return true;
    };

    const scheduleMeasure = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        measureTarget();
      });
    };

    // Initial check + MutationObserver wait for lazily mounted route view
    const foundNow = measureTarget();
    let observer: MutationObserver | null = null;
    if (!foundNow && typeof MutationObserver !== 'undefined') {
      observer = new MutationObserver(() => {
        if (measureTarget() && observer) {
          observer.disconnect();
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }

    // Graceful centered-card fallback if target never mounts within 900ms
    const fallbackTimeout = window.setTimeout(() => {
      if (!cancelled && !measureTarget()) {
        setTargetRect(null);
      }
      observer?.disconnect();
    }, 900);

    window.addEventListener('resize', scheduleMeasure);
    window.addEventListener('scroll', scheduleMeasure, true);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(fallbackTimeout);
      observer?.disconnect();
      window.removeEventListener('resize', scheduleMeasure);
      window.removeEventListener('scroll', scheduleMeasure, true);
    };
  }, [isTourOpen, stepIndex, step.view, step.targetSelector, step.fallbackSelector, navigate]);

  const handleClose = useCallback(() => {
    void finishTour();
  }, [finishTour]);

  const handleNext = useCallback(() => {
    if (isLast) {
      void finishTour();
    } else {
      setStepIndex((i) => Math.min(TOUR_STEPS.length - 1, i + 1));
    }
  }, [isLast, finishTour]);

  const handleBack = useCallback(() => {
    setStepIndex((i) => Math.max(0, i - 1));
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    if (!isTourOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isTourOpen, handleClose]);

  const languageSelectOptions = useMemo(
    () =>
      LANGUAGE_OPTIONS.map((opt) => ({
        value: opt.code,
        label: opt.nativeLabel,
        badge: opt.badge,
        icon: <Globe className="w-3.5 h-3.5" />,
      })),
    []
  );

  // Compute collision-clamped popover coordinates around targetRect (or centered fallback)
  const popoverStyle = useMemo<React.CSSProperties>(() => {
    if (!targetRect || step.isLanguageStep) {
      return {
        position: 'fixed',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
      };
    }

    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    const cardW = Math.min(400, vw - 32);
    const cardH = 260;
    const margin = 16;

    // Prefer below target; if not enough room, try above; else beside; else clamp
    let top = targetRect.top + targetRect.height + 14;
    let left = targetRect.left + targetRect.width / 2 - cardW / 2;

    if (top + cardH > vh - margin) {
      const aboveTop = targetRect.top - cardH - 14;
      if (aboveTop >= margin) {
        top = aboveTop;
      } else {
        // Place beside tall sidebars cleanly
        top = Math.max(margin, Math.min(vh - cardH - margin, targetRect.top + 40));
        const rightSpace = vw - (targetRect.left + targetRect.width + 16);
        const leftSpace = targetRect.left - 16;
        if (rightSpace >= cardW) {
          left = targetRect.left + targetRect.width + 16;
        } else if (leftSpace >= cardW) {
          left = targetRect.left - cardW - 16;
        } else {
          left = (vw - cardW) / 2;
        }
      }
    }

    left = Math.max(margin, Math.min(vw - cardW - margin, left));
    top = Math.max(margin, Math.min(vh - cardH - margin, top));

    return {
      position: 'fixed',
      top: `${Math.round(top)}px`,
      left: `${Math.round(left)}px`,
      width: `${Math.round(cardW)}px`,
    };
  }, [targetRect, step.isLanguageStep]);

  if (!isTourOpen) return null;

  const progressPct = Math.round(((stepIndex + 1) / TOUR_STEPS.length) * 100);
  const stepLabel = t.tour.stepCounter
    .replace('{current}', formatDigits(stepIndex + 1, locale))
    .replace('{total}', formatDigits(TOUR_STEPS.length, locale));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.tour[step.titleKey]}
      data-testid="guided-tour"
      className="fixed inset-0 z-[100]"
    >
      {/* Dimmed Backdrop with SVG Spotlight Cutout */}
      <svg
        className="fixed inset-0 w-full h-full pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <mask id="daymark-tour-spotlight-mask">
            <rect width="100%" height="100%" fill="white" />
            {targetRect && !step.isLanguageStep && (
              <rect
                x={targetRect.left}
                y={targetRect.top}
                width={targetRect.width}
                height={targetRect.height}
                rx={16}
                ry={16}
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="rgba(4, 8, 18, 0.72)"
          mask="url(#daymark-tour-spotlight-mask)"
        />
      </svg>

      {/* Luminous Ring Highlight around Target Element */}
      {targetRect && !step.isLanguageStep && (
        <div
          className="fixed pointer-events-none rounded-2xl ring-2 ring-accent shadow-[0_0_0_4px_rgba(59,130,246,0.22)] transition-all duration-200"
          style={{
            top: targetRect.top,
            left: targetRect.left,
            width: targetRect.width,
            height: targetRect.height,
          }}
        />
      )}

      {/* Interactive Tour Card */}
      <div
        style={popoverStyle}
        className={cn(
          'z-[102] rounded-2xl border border-border-strong bg-surface text-text-main shadow-modal p-5 md:p-6 flex flex-col gap-4',
          step.isLanguageStep && 'w-[min(520px,calc(100vw-2rem))]'
        )}
      >
        {/* Top Progress Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-accent text-xs font-bold">
            <span className="w-7 h-7 rounded-lg bg-accent-soft flex items-center justify-center shrink-0">
              {step.isLanguageStep ? (
                <Sparkles className="w-4 h-4" />
              ) : (
                <Compass className="w-4 h-4" />
              )}
            </span>
            <span className="font-mono tabular-nums">{stepLabel}</span>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-text-muted hover:text-text-main hover:bg-elevated transition-colors"
          >
            <span>{t.tour.skipTour}</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Segmented Progress Bar */}
        <div className="w-full h-1.5 bg-elevated rounded-full overflow-hidden">
          <div
            className="h-full bg-accent rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Step Copy */}
        <div className="space-y-1.5">
          <h3 className="font-display text-base md:text-lg font-extrabold text-text-main leading-snug">
            {t.tour[step.titleKey]}
          </h3>
          <p className="text-xs md:text-[13px] text-text-muted leading-relaxed">
            {t.tour[step.bodyKey]}
          </p>
        </div>

        {/* Step 0: Live 4-Language Selector (Visual Cards + Custom Graphical Select) */}
        {step.isLanguageStep && (
          <div className="space-y-3 pt-1">
            <label className="block text-xs font-bold text-text-main">
              {t.tour.chooseLanguageLabel}
            </label>

            <div className="grid grid-cols-2 gap-2">
              {LANGUAGE_OPTIONS.map((lang) => {
                const active = locale === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    data-testid={`tour-lang-${lang.code}`}
                    onClick={() => void switchLanguage(lang.code)}
                    className={cn(
                      'flex items-center justify-between gap-2 p-3 rounded-xl border text-start transition-all',
                      active
                        ? 'border-accent bg-accent-soft text-accent shadow-xs ring-1 ring-accent/30'
                        : 'border-border-subtle bg-canvas hover:border-border-strong text-text-main'
                    )}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{lang.nativeLabel}</div>
                      <div className="text-[10px] text-text-muted font-mono uppercase mt-0.5">
                        {lang.badge} • {lang.dir}
                      </div>
                    </div>
                    {active && (
                      <span className="w-5 h-5 rounded-full bg-accent text-white flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <Select
              size="sm"
              value={locale}
              onValueChange={(val) => void switchLanguage(val as Locale)}
              options={languageSelectOptions}
              ariaLabel={t.tour.chooseLanguageLabel}
            />
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-border-subtle">
          <button
            type="button"
            disabled={isFirst}
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-text-muted hover:text-text-main hover:bg-elevated transition-colors disabled:opacity-35 disabled:pointer-events-none"
          >
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
            <span>{t.common.back}</span>
          </button>

          <button
            type="button"
            data-testid="tour-next-btn"
            onClick={handleNext}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold shadow-sm transition-all active:scale-[0.98]"
          >
            <span>
              {isFirst ? t.tour.startTour : isLast ? t.tour.finishTour : t.common.next}
            </span>
            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </button>
        </div>
      </div>
    </div>
  );
}
