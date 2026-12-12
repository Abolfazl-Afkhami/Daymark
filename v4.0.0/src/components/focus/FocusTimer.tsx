import { useMemo } from 'react';
import {
  Clock,
  Eye,
  Pause,
  Play,
  Sparkles,
  Square,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useFocusTimer } from '@/application/stores/FocusTimerContext';
import type { SessionType } from '@/application/stores/FocusTimerContext';
import { FOCUS_BREAK_PRESETS, resolveBreakMinutesForDuration } from '@/domain/sessions/break-protocol';
import type { AmbientNoiseMode } from '@/infrastructure/audio/focus-audio';
import type { CategoryRow, GoalRow, ProjectRow } from '@/infrastructure/db/schema';
import { formatDigits } from '@/domain/calendar/format-date';
import { useI18n } from '@/i18n';
import { Select } from '@/components/ui/Select';
import { cn } from '@/lib/cn';

interface FocusTimerProps {
  categories: CategoryRow[];
  goals: GoalRow[];
  projects: ProjectRow[];
}

export function FocusTimer({ categories, goals, projects }: FocusTimerProps) {
  const {
    mode,
    setMode,
    plannedMinutes,
    selectPresetMinutes,
    isRunning,
    elapsedSeconds,
    noiseMode,
    setNoiseMode,
    noiseVolume,
    setNoiseVolume,
    categoryId,
    setCategoryId,
    projectId,
    setProjectId,
    goalId,
    setGoalId,
    sessionType,
    setSessionType,
    questionsCompleted,
    setQuestionsCompleted,
    sessionNotes,
    setSessionNotes,
    previousResumeNote,
    showEyeNotice,
    dismissEyeNotice,
    start,
    pause,
    stopAndOpenBreak,
  } = useFocusTimer();

  const { t, locale } = useI18n();

  const targetSeconds = mode === 'timer' ? plannedMinutes * 60 : 3600;
  const displaySeconds =
    mode === 'timer' ? Math.max(0, targetSeconds - elapsedSeconds) : elapsedSeconds;

  const hh = Math.floor(displaySeconds / 3600);
  const mm = String(Math.floor((displaySeconds % 3600) / 60)).padStart(2, '0');
  const ss = String(displaySeconds % 60).padStart(2, '0');
  const clockText = hh > 0 ? `${String(hh).padStart(2, '0')}:${mm}:${ss}` : `${mm}:${ss}`;

  const progressRatio =
    mode === 'timer'
      ? Math.min(1, elapsedSeconds / Math.max(1, targetSeconds))
      : (elapsedSeconds % 3600) / 3600;

  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);

  const recommendedBreak = resolveBreakMinutesForDuration(plannedMinutes);

  const categoryOptions = useMemo(
    () =>
      categories.map((c) => ({
        value: c.id,
        label: t(`category.${c.id}`, c.name),
        colorDot: c.colorHex,
      })),
    [categories, t]
  );

  const sessionTypeOptions = useMemo(
    () => [
      { value: 'STUDY', label: t.focus.typeStudy },
      { value: 'PRACTICE_QUESTIONS', label: t.focus.typePractice },
      { value: 'ERROR_REVIEW', label: t.focus.typeErrorReview },
      { value: 'CODING', label: t.focus.typeCoding },
      { value: 'RESEARCH', label: t.focus.typeResearch },
      { value: 'MOCK_EXAM', label: t.focus.typeMockExam },
    ],
    [t.focus]
  );

  const goalOptions = useMemo(
    () => [
      { value: '', label: t.focus.noDirectGoal },
      ...goals
        .filter((g) => g.status === 'ACTIVE')
        .map((g) => ({ value: g.id, label: g.title })),
    ],
    [goals, t.focus.noDirectGoal]
  );

  const projectOptions = useMemo(
    () => [
      { value: '', label: t.focus.noDirectProject },
      ...projects
        .filter((p) => p.status === 'ACTIVE')
        .map((p) => ({ value: p.id, label: p.title })),
    ],
    [projects, t.focus.noDirectProject]
  );

  const noiseOptions = useMemo(
    () => [
      {
        value: 'off',
        label: t.focus.noiseDisabled,
        icon: <VolumeX className="w-3.5 h-3.5" />,
      },
      {
        value: 'brown',
        label: t.focus.brownNoise,
        icon: <Volume2 className="w-3.5 h-3.5 text-amber-500" />,
      },
      {
        value: 'white',
        label: t.focus.whiteNoise,
        icon: <Volume2 className="w-3.5 h-3.5 text-blue-400" />,
      },
    ],
    [t.focus]
  );

  const statusLabel = isRunning
    ? t.focus.statusWorking
    : elapsedSeconds > 0
    ? t.focus.statusPaused
    : t.focus.statusReady;

  return (
    <section
      data-tour="focus-timer"
      className="bg-surface border border-border-subtle rounded-3xl p-5 sm:p-7 shadow-card space-y-6"
    >
      {/* Top Mode Switcher + Ambient Audio */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-xl bg-elevated border border-border-subtle">
          <button
            type="button"
            disabled={isRunning}
            onClick={() => setMode('stopwatch')}
            className={cn(
              'flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all disabled:opacity-50',
              mode === 'stopwatch'
                ? 'bg-accent text-white shadow-xs'
                : 'text-text-muted hover:text-text-main'
            )}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{t.focus.tabStopwatch}</span>
          </button>
          <button
            type="button"
            disabled={isRunning}
            onClick={() => setMode('timer')}
            className={cn(
              'flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all disabled:opacity-50',
              mode === 'timer'
                ? 'bg-accent text-white shadow-xs'
                : 'text-text-muted hover:text-text-main'
            )}
          >
            <Timer className="w-3.5 h-3.5" />
            <span>{t.focus.tabTimer}</span>
          </button>
        </div>

        {/* Ambient Noise Controls */}
        <div className="flex items-center gap-2.5">
          <div className="w-40">
            <Select
              size="sm"
              value={noiseMode}
              onValueChange={(v) => setNoiseMode(v as AmbientNoiseMode)}
              options={noiseOptions}
              ariaLabel={t.focus.focusSound}
            />
          </div>
          {noiseMode !== 'off' && (
            <div className="flex items-center gap-2 bg-elevated px-2.5 h-9 rounded-xl border border-border-subtle">
              <Volume2 className="w-3.5 h-3.5 text-accent shrink-0" />
              <input
                type="range"
                min={0.02}
                max={0.5}
                step={0.02}
                value={noiseVolume}
                onChange={(e) => setNoiseVolume(Number(e.target.value))}
                aria-label={t.focus.soundVolume}
                className="w-16 accent-[var(--accent)] cursor-pointer"
              />
            </div>
          )}
        </div>
      </div>

      {/* Previous Resume Note Banner */}
      {previousResumeNote && (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-accent-soft/75 border border-accent/25 text-xs">
          <Sparkles className="w-4 h-4 text-accent shrink-0 mt-0.5" />
          <div className="min-w-0">
            <div className="font-bold text-accent text-[11px]">{t.focus.resumeFromNoteTitle}</div>
            <div className="text-text-main mt-0.5 break-words">{previousResumeNote}</div>
          </div>
        </div>
      )}

      {/* 20-20-20 Eye Care Notice */}
      {showEyeNotice && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-emerald-500/12 border border-emerald-500/30 text-xs text-emerald-500">
          <div className="flex items-center gap-2.5 min-w-0">
            <Eye className="w-4 h-4 shrink-0" />
            <span className="font-semibold">{t.focus.eyeNoticeReminder}</span>
          </div>
          <button
            type="button"
            onClick={dismissEyeNotice}
            className="p-1 rounded-lg hover:bg-emerald-500/20 transition-colors shrink-0"
            aria-label={t.common.close}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Circular Ring Clock & Controls */}
      <div className="flex flex-col items-center gap-5 py-2">
        <div className="relative w-60 h-60 flex items-center justify-center">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 240 240">
            <circle
              cx="120"
              cy="120"
              r={radius}
              fill="none"
              stroke="var(--border-subtle)"
              strokeWidth="10"
            />
            <circle
              cx="120"
              cy="120"
              r={radius}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-500"
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
            <span
              className={cn(
                'px-2.5 py-0.5 rounded-full text-[11px] font-bold mb-2',
                isRunning
                  ? 'bg-status-complete/15 text-status-complete'
                  : elapsedSeconds > 0
                  ? 'bg-status-partial/15 text-status-partial'
                  : 'bg-elevated text-text-muted'
              )}
            >
              {statusLabel}
            </span>
            <div
              className="text-4xl font-display font-extrabold font-mono tabular-nums tracking-tight text-text-main"
              dir="ltr"
            >
              {formatDigits(clockText, locale)}
            </div>
            {mode === 'timer' && (
              <div className="text-[11px] text-text-muted mt-1.5 font-mono tabular-nums">
                {t.focus.breakRest}: {formatDigits(recommendedBreak, locale)} {t.common.minutes}
              </div>
            )}
          </div>
        </div>

        {/* Smart Timer Presets */}
        {mode === 'timer' && (
          <div className="w-full max-w-xl space-y-2 text-center">
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {FOCUS_BREAK_PRESETS.map((preset) => {
                const active = plannedMinutes === preset.focusMinutes;
                return (
                  <button
                    key={preset.focusMinutes}
                    type="button"
                    disabled={isRunning}
                    onClick={() => selectPresetMinutes(preset.focusMinutes)}
                    className={cn(
                      'px-3 py-1.5 rounded-xl text-xs font-mono font-bold tabular-nums border transition-all disabled:opacity-50',
                      active
                        ? 'bg-accent text-white border-accent shadow-xs'
                        : 'bg-canvas border-border-subtle text-text-muted hover:text-text-main hover:border-border-strong'
                    )}
                  >
                    {formatDigits(preset.focusMinutes, locale)}m
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-text-muted">{t.focus.presetDisclaimer}</p>
          </div>
        )}

        {/* Start / Pause / Stop Controls */}
        <div className="flex items-center gap-3">
          {!isRunning ? (
            <button
              type="button"
              onClick={start}
              className="flex items-center gap-2 px-7 py-3 rounded-2xl bg-accent hover:bg-accent-hover text-white text-sm font-bold shadow-md transition-all active:scale-[0.98]"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{elapsedSeconds > 0 ? t.focus.resumeFocus : t.focus.startFocus}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={pause}
              className="flex items-center gap-2 px-7 py-3 rounded-2xl bg-status-partial text-white text-sm font-bold shadow-md hover:opacity-95 transition-all active:scale-[0.98]"
            >
              <Pause className="w-4 h-4 fill-current" />
              <span>{t.focus.pauseFocus}</span>
            </button>
          )}

          {(isRunning || elapsedSeconds > 0) && (
            <button
              type="button"
              onClick={stopAndOpenBreak}
              className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-elevated hover:bg-status-missed hover:text-white border border-border-subtle text-text-main text-sm font-bold transition-colors"
            >
              <Square className="w-4 h-4 fill-current" />
              <span>{t.focus.stopAndSave}</span>
            </button>
          )}
        </div>
      </div>

      {/* Session Metadata Grid (All Custom Radix Selects) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-border-subtle">
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-text-muted">{t.focus.categoryLabel}</label>
          <Select
            size="sm"
            value={categoryId}
            onValueChange={setCategoryId}
            options={categoryOptions}
            ariaLabel={t.focus.categoryLabel}
          />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-text-muted">
            {t.focus.sessionTypeLabel}
          </label>
          <Select
            size="sm"
            value={sessionType}
            onValueChange={(v) => setSessionType(v as SessionType)}
            options={sessionTypeOptions}
            ariaLabel={t.focus.sessionTypeLabel}
          />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-text-muted">{t.focus.goalLabel}</label>
          <Select
            size="sm"
            value={goalId}
            onValueChange={setGoalId}
            options={goalOptions}
            ariaLabel={t.focus.goalLabel}
          />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-text-muted">{t.focus.projectLabel}</label>
          <Select
            size="sm"
            value={projectId}
            onValueChange={setProjectId}
            options={projectOptions}
            ariaLabel={t.focus.projectLabel}
          />
        </div>

        <div className="space-y-1 sm:col-span-2 lg:col-span-3">
          <label className="text-[11px] font-semibold text-text-muted">{t.focus.notesLabel}</label>
          <input
            type="text"
            value={sessionNotes}
            onChange={(e) => setSessionNotes(e.target.value)}
            placeholder={t.focus.topicPlaceholder}
            className="w-full h-9 px-3 rounded-xl bg-canvas border border-border-subtle text-xs text-text-main placeholder:text-text-muted focus:outline-none focus:border-accent"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-text-muted">
            {t.focus.questionsLabel}
          </label>
          <input
            type="number"
            min={0}
            value={questionsCompleted || ''}
            onChange={(e) => setQuestionsCompleted(Math.max(0, Number(e.target.value) || 0))}
            placeholder="0"
            className="w-full h-9 px-3 rounded-xl bg-canvas border border-border-subtle text-xs font-mono text-text-main placeholder:text-text-muted focus:outline-none focus:border-accent"
          />
        </div>
      </div>
    </section>
  );
}
