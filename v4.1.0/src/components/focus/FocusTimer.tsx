import { useMemo, useState } from 'react';
import {
  Clock,
  Eye,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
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
import {
  clampTimerMinutes,
  formatClockText,
  MAX_TIMER_MINUTES,
  MIN_TIMER_MINUTES,
} from '@/domain/sessions/timer-engine';
import type { AmbientNoiseMode } from '@/infrastructure/audio/focus-audio';
import type { CategoryRow, GoalRow, ProjectRow } from '@/infrastructure/db/schema';
import { formatDigits } from '@/domain/calendar/format-date';
import { useApp } from '@/application/stores/AppContext';
import { useI18n } from '@/i18n';
import { Select } from '@/components/ui/Select';
import { cn } from '@/lib/cn';

interface FocusTimerProps {
  categories: CategoryRow[];
  goals: GoalRow[];
  projects: ProjectRow[];
}

const PRESET_MINUTE_CHOICES = [15, ...FOCUS_BREAK_PRESETS.map((p) => p.focusMinutes)];

export function FocusTimer({ categories, goals, projects }: FocusTimerProps) {
  const {
    mode,
    status,
    setMode,
    plannedMinutes,
    selectPresetMinutes,
    setCustomMinutes,
    extendMinutes,
    isRunning,
    elapsedSeconds,
    displaySeconds,
    progressRatio,
    progressPercent,
    estimatedEndAtMs,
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
    reset,
    stopAndOpenBreak,
  } = useFocusTimer();

  const { preferences } = useApp();
  const { t, locale } = useI18n();
  const [customInput, setCustomInput] = useState<string>('');

  const clockText = formatClockText(displaySeconds);
  const elapsedText = formatClockText(elapsedSeconds);
  const targetText = formatClockText(plannedMinutes * 60);

  // High-visibility dual-layer SVG progress ring geometry
  const size = 264;
  const center = size / 2;
  const radius = 112;
  const circumference = 2 * Math.PI * radius;
  // Show a crisp minimum arc sliver while running so progress is immediately visible from second 1
  const visualRatio =
    isRunning && progressRatio < 0.008 ? 0.008 : Math.min(1, Math.max(0, progressRatio));
  const strokeDashoffset = circumference * (1 - visualRatio);

  // Moving progress tip indicator coordinates along the circle (starts at 12 o'clock: -PI/2)
  const angleRad = -Math.PI / 2 + visualRatio * 2 * Math.PI;
  const headX = center + radius * Math.cos(angleRad);
  const headY = center + radius * Math.sin(angleRad);
  const showProgressArc = status !== 'idle' || elapsedSeconds > 0;

  const ringStrokeColor =
    status === 'completed'
      ? 'var(--status-complete)'
      : status === 'paused'
      ? 'var(--status-partial)'
      : 'var(--accent-primary)';

  const recommendedBreak = resolveBreakMinutesForDuration(plannedMinutes);

  const estimatedEndLabel = useMemo(() => {
    if (!estimatedEndAtMs) return null;
    try {
      const formatted = new Intl.DateTimeFormat(locale === 'fa' ? 'fa-IR' : locale === 'ar' ? 'ar' : 'en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
        timeZone: preferences.timeZone || undefined,
      }).format(new Date(estimatedEndAtMs));
      return formatDigits(formatted, locale);
    } catch {
      const dt = new Date(estimatedEndAtMs);
      const hm = `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
      return formatDigits(hm, locale);
    }
  }, [estimatedEndAtMs, locale, preferences.timeZone]);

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

  const statusLabel =
    status === 'running'
      ? t.focus.statusWorking
      : status === 'paused'
      ? t.focus.statusPaused
      : status === 'completed'
      ? t.common.completed
      : t.focus.statusReady;

  const handleApplyCustomMinutes = () => {
    const parsed = Number(customInput);
    if (!Number.isFinite(parsed) || parsed < MIN_TIMER_MINUTES) return;
    setCustomMinutes(clampTimerMinutes(parsed));
    setCustomInput('');
  };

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
                className="w-16 accent-[var(--accent-primary)] cursor-pointer"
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
        <div
          className="relative w-64 h-64 sm:w-[272px] sm:h-[272px] 2xl:w-[292px] 2xl:h-[292px] flex items-center justify-center"
          data-testid="focus-timer-ring"
        >
          <svg
            className="w-full h-full overflow-visible"
            viewBox={`0 0 ${size} ${size}`}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressPercent}
            aria-label={mode === 'timer' ? t.focus.tabTimer : t.focus.tabStopwatch}
          >
            {/* Outer subtle halo when running */}
            <circle
              cx={center}
              cy={center}
              r={radius + 9}
              fill="none"
              stroke={ringStrokeColor}
              strokeOpacity={isRunning ? 0.14 : 0.04}
              strokeWidth="2"
              className="transition-opacity duration-500"
            />

            {/* Background Track Circle */}
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="var(--border-strong)"
              strokeOpacity={0.42}
              strokeWidth="12"
            />

            {/* Soft Glow Underlay Arc */}
            {showProgressArc && (
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke={ringStrokeColor}
                strokeOpacity={0.22}
                strokeWidth="18"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                transform={`rotate(-90 ${center} ${center})`}
                className="transition-[stroke-dashoffset] duration-300 ease-linear"
              />
            )}

            {/* Primary Vivid Progress Ring */}
            {showProgressArc && (
              <circle
                data-testid="focus-timer-progress-arc"
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke={ringStrokeColor}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                transform={`rotate(-90 ${center} ${center})`}
                className="transition-[stroke-dashoffset] duration-300 ease-linear"
              />
            )}

            {/* Luminous Moving Tip Dot */}
            {showProgressArc && (
              <circle
                cx={headX}
                cy={headY}
                r={isRunning ? 7.5 : 6}
                fill={ringStrokeColor}
                stroke="var(--bg-surface)"
                strokeWidth="2.5"
              />
            )}
          </svg>

          {/* Center Digital Readout */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 pointer-events-none">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold mb-2',
                status === 'running'
                  ? 'bg-status-complete/15 text-status-complete'
                  : status === 'paused'
                  ? 'bg-status-partial/15 text-status-partial'
                  : status === 'completed'
                  ? 'bg-status-complete/20 text-status-complete'
                  : 'bg-elevated text-text-muted'
              )}
            >
              {isRunning && (
                <span className="w-1.5 h-1.5 rounded-full bg-status-complete animate-ping" />
              )}
              <span>{statusLabel}</span>
            </span>

            <div
              data-testid="focus-timer-clock"
              className="text-4xl sm:text-[42px] leading-none font-display font-extrabold font-mono tabular-nums tracking-tight text-text-main"
              dir="ltr"
            >
              {formatDigits(clockText, locale)}
            </div>

            {mode === 'timer' ? (
              <div className="mt-2.5 space-y-0.5 text-[11px] font-mono tabular-nums text-text-muted">
                {status !== 'idle' ? (
                  <div className="flex items-center justify-center gap-1.5">
                    <span className="font-bold text-accent">
                      {formatDigits(`${progressPercent}%`, locale)}
                    </span>
                    <span className="opacity-50">·</span>
                    <span dir="ltr">
                      {formatDigits(`${elapsedText} / ${targetText}`, locale)}
                    </span>
                  </div>
                ) : (
                  <div>
                    {t.focus.breakRest}: {formatDigits(recommendedBreak, locale)}{' '}
                    {t.common.minutes}
                  </div>
                )}
                {estimatedEndLabel && (
                  <div className="text-[10px] text-text-subtle">
                    {t.focus.endsAt}: {estimatedEndLabel}
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-2.5 text-[11px] font-mono tabular-nums text-text-muted">
                {t.focus.tabStopwatch}
              </div>
            )}
          </div>
        </div>

        {/* Smart Timer Presets & Custom Duration */}
        {mode === 'timer' && (
          <div className="w-full max-w-2xl space-y-3 text-center">
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {PRESET_MINUTE_CHOICES.map((mins) => {
                const active = plannedMinutes === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    disabled={isRunning}
                    onClick={() => selectPresetMinutes(mins)}
                    className={cn(
                      'px-3 py-1.5 rounded-xl text-xs font-mono font-bold tabular-nums border transition-all disabled:opacity-45',
                      active
                        ? 'bg-accent text-white border-accent shadow-xs'
                        : 'bg-canvas border-border-subtle text-text-muted hover:text-text-main hover:border-border-strong'
                    )}
                  >
                    {formatDigits(mins, locale)}m
                  </button>
                );
              })}
            </div>

            {/* Custom Duration Stepper + Live +5m Extend */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {!isRunning ? (
                <div className="inline-flex items-center gap-1.5 p-1.5 rounded-xl bg-canvas border border-border-subtle">
                  <button
                    type="button"
                    onClick={() => selectPresetMinutes(Math.max(MIN_TIMER_MINUTES, plannedMinutes - 5))}
                    className="h-8 w-8 rounded-lg bg-elevated hover:bg-accent-soft hover:text-accent flex items-center justify-center text-text-muted transition-colors shrink-0"
                    aria-label="-5m"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="number"
                    min={MIN_TIMER_MINUTES}
                    max={MAX_TIMER_MINUTES}
                    value={customInput}
                    onChange={(e) => setCustomInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleApplyCustomMinutes();
                      }
                    }}
                    placeholder={t.focus.customMinutesPlaceholder}
                    aria-label={t.focus.customMinutesLabel}
                    className="w-32 sm:w-36 h-8 px-2.5 rounded-lg bg-surface border border-border-subtle text-xs font-mono text-center text-text-main placeholder:text-text-muted focus:outline-none focus:border-accent"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCustomMinutes}
                    disabled={!customInput.trim()}
                    className="h-8 px-3 rounded-lg bg-accent-soft text-accent hover:bg-accent hover:text-white text-[11px] font-bold transition-colors disabled:opacity-40 shrink-0"
                  >
                    {t.common.confirm}
                  </button>
                  <button
                    type="button"
                    onClick={() => selectPresetMinutes(Math.min(MAX_TIMER_MINUTES, plannedMinutes + 5))}
                    className="h-8 w-8 rounded-lg bg-elevated hover:bg-accent-soft hover:text-accent flex items-center justify-center text-text-muted transition-colors shrink-0"
                    aria-label="+5m"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => extendMinutes(5)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-elevated hover:bg-accent-soft hover:text-accent border border-border-subtle text-xs font-mono font-bold text-text-muted transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t.focus.extendFiveMin}</span>
                </button>
              )}
            </div>

            <p className="text-[11px] text-text-muted">{t.focus.presetDisclaimer}</p>
          </div>
        )}

        {/* Start / Pause / Stop / Reset Controls */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          {!isRunning ? (
            <button
              type="button"
              onClick={start}
              className="flex items-center gap-2 px-7 py-3 rounded-2xl bg-accent hover:bg-accent-hover text-white text-sm font-bold shadow-md transition-all active:scale-[0.98]"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{status === 'paused' ? t.focus.resumeFocus : t.focus.startFocus}</span>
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

          {status === 'paused' && (
            <button
              type="button"
              onClick={reset}
              className="flex items-center gap-1.5 px-4 py-3 rounded-2xl bg-canvas hover:bg-elevated border border-border-subtle text-text-muted hover:text-text-main text-xs font-bold transition-colors"
              title={t.focus.resetTimer}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.focus.resetTimer}</span>
            </button>
          )}
        </div>
      </div>

      {/* Session Metadata Grid (All Custom Radix Selects) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-border-subtle">
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-text-muted">
            {t.focus.categoryLabel}
          </label>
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
          <label className="text-[11px] font-semibold text-text-muted">
            {t.focus.projectLabel}
          </label>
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
