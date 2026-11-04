// src/components/focus/BreakProtocolModal.tsx
import React, { useState, useEffect } from 'react';
import { useI18n } from '@/lib/i18n';
import {
  getBreakStage,
  BREAK_STAGES,
  BreakStageInfo,
} from '@/domain/sessions/break-protocol';
import { focusAudio } from '@/lib/audio/focus-audio';
import {
  Coffee,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  ArrowRight,
  Clock,
  Sparkles,
  Info,
} from 'lucide-react';

interface BreakProtocolModalProps {
  totalBreakMinutes: number;
  initialResumeNote?: string;
  onFinishBreak: (resumeNote: string) => void;
  onSkipBreak: () => void;
}

export function BreakProtocolModal({
  totalBreakMinutes,
  initialResumeNote = '',
  onFinishBreak,
  onSkipBreak,
}: BreakProtocolModalProps) {
  const { t } = useI18n();
  const totalBreakSeconds = Math.max(60, totalBreakMinutes * 60);

  const [elapsedBreakSeconds, setElapsedBreakSeconds] = useState(0);
  const [resumeNote, setResumeNote] = useState(initialResumeNote);

  useEffect(() => {
    focusAudio.notifySessionComplete();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedBreakSeconds((prev) => {
        if (prev >= totalBreakSeconds) {
          clearInterval(timer);
          return totalBreakSeconds;
        }
        return prev + 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [totalBreakSeconds]);

  const activeStage = getBreakStage(elapsedBreakSeconds, totalBreakSeconds);
  const remainingSeconds = Math.max(0, totalBreakSeconds - elapsedBreakSeconds);
  const remMin = Math.floor(remainingSeconds / 60);
  const remSec = remainingSeconds % 60;
  const isBreakComplete = remainingSeconds === 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl bg-surface border border-border-subtle shadow-2xl p-6 md:p-8 flex flex-col gap-6">
        {/* Header with Countdown */}
        <div className="flex items-center justify-between pb-4 border-b border-border-subtle">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-accent/15 text-accent flex items-center justify-center">
              <Coffee className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-black text-text-main">
                {t('break.modalTitle')}
              </h2>
              <p className="text-xs text-text-muted">
                {totalBreakMinutes} {t('common.minutes')} {t('break.modalTitle')}
              </p>
            </div>
          </div>

          <div className="flex items-baseline gap-1 bg-elevated px-4 py-2 rounded-2xl border border-border-subtle font-mono tabular-nums">
            <span className="text-2xl font-black text-accent">
              {String(remMin).padStart(2, '0')}:{String(remSec).padStart(2, '0')}
            </span>
          </div>
        </div>

        {/* 4 Protocol Stages Progress Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {BREAK_STAGES.map((s) => {
            const isCurrent = activeStage.stage === s.stage;
            const isPast = activeStage.stage > s.stage;

            return (
              <div
                key={s.stage}
                className={`p-4 rounded-2xl border transition-all flex flex-col gap-2 ${
                  isCurrent
                    ? 'bg-accent/10 border-accent shadow-sm'
                    : isPast
                    ? 'bg-elevated/40 border-border-subtle opacity-70'
                    : 'bg-elevated/20 border-border-subtle/50 opacity-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                        isCurrent
                          ? 'bg-accent text-white'
                          : isPast
                          ? 'bg-status-complete text-white'
                          : 'bg-elevated text-text-muted'
                      }`}
                    >
                      {isPast ? <CheckCircle2 className="w-4 h-4" /> : s.stage}
                    </span>
                    <span className="text-xs font-bold text-text-main">
                      {t(s.titleKey)}
                    </span>
                  </div>
                  {isCurrent && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-accent text-white animate-pulse">
                      {t.focus.activePhase}
                    </span>
                  )}
                </div>
                <p className="text-xs text-text-muted leading-relaxed">
                  {t(s.descKey)}
                </p>

                {/* Stage 1 Resume Note Input Field */}
                {s.stage === 1 && (
                  <div className="mt-2 flex flex-col gap-1.5">
                    <label className="text-[11px] font-bold text-text-main">
                      {t('break.resumeInputLabel')}
                    </label>
                    <input
                      type="text"
                      value={resumeNote}
                      onChange={(e) => setResumeNote(e.target.value)}
                      placeholder={t('break.resumeInputPlaceholder')}
                      className="w-full px-3 py-2 text-xs rounded-xl bg-surface border border-border-subtle focus:border-accent focus:outline-none"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* What NOT to do & 3 Simple Rules */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-2xl bg-elevated/50 border border-border-subtle text-xs">
          {/* Avoid */}
          <div className="flex flex-col gap-2">
            <span className="font-bold text-status-missed flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" />
              {t('break.avoidTitle')}
            </span>
            <ul className="space-y-1.5 text-text-muted list-disc list-inside">
              <li>{t('break.avoid1')}</li>
              <li>{t('break.avoid2')}</li>
              <li>{t('break.avoid3')}</li>
            </ul>
          </div>

          {/* 3 Rules */}
          <div className="flex flex-col gap-2">
            <span className="font-bold text-status-complete flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              {t('break.rulesTitle')}
            </span>
            <ul className="space-y-1.5 text-text-muted">
              <li>
                {t('break.ruleMental')}
              </li>
              <li>
                {t('break.rulePhysical')}
              </li>
              <li>
                {t('break.ruleAction')}
              </li>
            </ul>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={onSkipBreak}
            className="py-2.5 px-4 rounded-xl text-text-muted hover:text-text-main hover:bg-elevated text-xs font-semibold transition-colors"
          >
            {t('break.skipBreak')}
          </button>

          <button
            type="button"
            onClick={() => onFinishBreak(resumeNote)}
            className="py-3 px-6 rounded-xl bg-accent hover:opacity-95 text-white font-bold text-xs shadow-md flex items-center gap-2 transition-transform active:scale-[0.98]"
          >
            <span>{isBreakComplete ? t('break.finishBreak') : t.focus.finishBreakAndReturn}</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </button>
        </div>
      </div>
    </div>
  );
}
