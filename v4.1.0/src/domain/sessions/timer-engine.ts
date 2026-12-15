export type FocusMode = 'stopwatch' | 'timer';
export type FocusTimerStatus = 'idle' | 'running' | 'paused' | 'completed';

export const MIN_TIMER_MINUTES = 1;
export const MAX_TIMER_MINUTES = 240;
export const MIN_LOGGABLE_SECONDS = 30;
export const EYE_NOTICE_INTERVAL_SECONDS = 1200; // 20 minutes
export const EYE_NOTICE_MIN_TARGET_SECONDS = 3000; // 50 minutes

export interface FocusTimerEngineState {
  version: 2;
  mode: FocusMode;
  status: FocusTimerStatus;
  plannedMinutes: number;
  /** Exact focused milliseconds accrued prior to the currently running segment. */
  accumulatedMs: number;
  /** Epoch ms when the current active focus segment began (null when not running). */
  segmentStartedAtMs: number | null;
  /** Epoch ms when the session originally started (audit/display only). */
  sessionFirstStartedAtMs: number | null;
  /** Epoch ms when focus ended (stopped or completed) — strictly excludes break time. */
  completedAtMs: number | null;
  /** Tracks the highest 20-minute eye-care milestone already fired so background jumps never miss it. */
  lastEyeNoticeMilestone: number;
}

export interface FocusTimerSnapshot {
  elapsedMs: number;
  elapsedSeconds: number;
  targetMs: number;
  targetSeconds: number;
  remainingMs: number;
  remainingSeconds: number;
  displaySeconds: number;
  progressRatio: number;
  progressPercent: number;
  isTimerCompleted: boolean;
  estimatedEndAtMs: number | null;
  shouldShowEyeNotice: boolean;
  eyeNoticeMilestone: number;
}

export interface NetSessionWindow {
  startTimeUtc: string;
  endTimeUtc: string;
  durationMinutes: number;
  focusedSeconds: number;
}

export function clampTimerMinutes(minutes: number): number {
  if (!Number.isFinite(minutes)) return 25;
  return Math.max(MIN_TIMER_MINUTES, Math.min(MAX_TIMER_MINUTES, Math.round(minutes)));
}

export function createInitialTimerState(
  mode: FocusMode = 'timer',
  plannedMinutes = 25
): FocusTimerEngineState {
  return {
    version: 2,
    mode,
    status: 'idle',
    plannedMinutes: clampTimerMinutes(plannedMinutes),
    accumulatedMs: 0,
    segmentStartedAtMs: null,
    sessionFirstStartedAtMs: null,
    completedAtMs: null,
    lastEyeNoticeMilestone: 0,
  };
}

export function computeRawElapsedMs(state: FocusTimerEngineState, nowMs: number): number {
  const base = Math.max(0, state.accumulatedMs);
  if (state.status === 'running' && state.segmentStartedAtMs !== null) {
    return base + Math.max(0, nowMs - state.segmentStartedAtMs);
  }
  return base;
}

export function computeTimerSnapshot(
  state: FocusTimerEngineState,
  nowMs: number
): FocusTimerSnapshot {
  const safePlanned = clampTimerMinutes(state.plannedMinutes);
  const targetMs = state.mode === 'timer' ? safePlanned * 60_000 : 3_600_000;
  const targetSeconds = Math.round(targetMs / 1000);

  const rawElapsedMs = computeRawElapsedMs(state, nowMs);
  const elapsedMs = state.mode === 'timer' ? Math.min(targetMs, rawElapsedMs) : rawElapsedMs;
  const elapsedSeconds = Math.floor(elapsedMs / 1000);

  const remainingMs = state.mode === 'timer' ? Math.max(0, targetMs - rawElapsedMs) : 0;
  // Ceiling avoids skipping the initial full minute (e.g. 25:00 -> 24:59) and hits 00:00 strictly at completion
  const remainingSeconds = state.mode === 'timer' ? Math.ceil(remainingMs / 1000) : 0;

  const displaySeconds = state.mode === 'timer' ? remainingSeconds : elapsedSeconds;

  const progressRatio =
    state.mode === 'timer'
      ? Math.min(1, Math.max(0, elapsedMs / Math.max(1, targetMs)))
      : (elapsedMs % 3_600_000) / 3_600_000;

  const progressPercent = Math.min(100, Math.max(0, Math.round(progressRatio * 100)));

  const isTimerCompleted =
    state.mode === 'timer' &&
    (state.status === 'completed' || (state.status === 'running' && rawElapsedMs >= targetMs));

  const estimatedEndAtMs =
    state.mode === 'timer' && state.status === 'running' && remainingMs > 0
      ? nowMs + remainingMs
      : null;

  const eyeEligible =
    state.mode === 'stopwatch' || targetSeconds >= EYE_NOTICE_MIN_TARGET_SECONDS;
  const currentMilestone = eyeEligible
    ? Math.floor(elapsedSeconds / EYE_NOTICE_INTERVAL_SECONDS)
    : 0;
  const shouldShowEyeNotice =
    state.status === 'running' &&
    !isTimerCompleted &&
    currentMilestone > 0 &&
    currentMilestone > state.lastEyeNoticeMilestone;

  return {
    elapsedMs,
    elapsedSeconds,
    targetMs,
    targetSeconds,
    remainingMs,
    remainingSeconds,
    displaySeconds,
    progressRatio,
    progressPercent,
    isTimerCompleted,
    estimatedEndAtMs,
    shouldShowEyeNotice,
    eyeNoticeMilestone: currentMilestone,
  };
}

export function startOrResumeTimer(
  state: FocusTimerEngineState,
  nowMs: number
): FocusTimerEngineState {
  if (state.status === 'running') return state;

  // Starting fresh after a completed timer resets accumulated time
  const isFresh = state.status === 'idle' || state.status === 'completed';
  return {
    ...state,
    status: 'running',
    accumulatedMs: isFresh ? 0 : Math.max(0, state.accumulatedMs),
    segmentStartedAtMs: nowMs,
    sessionFirstStartedAtMs: isFresh ? nowMs : (state.sessionFirstStartedAtMs ?? nowMs),
    completedAtMs: null,
    lastEyeNoticeMilestone: isFresh ? 0 : state.lastEyeNoticeMilestone,
  };
}

export function pauseTimer(
  state: FocusTimerEngineState,
  nowMs: number
): FocusTimerEngineState {
  if (state.status !== 'running') return state;
  const rawElapsed = computeRawElapsedMs(state, nowMs);
  const targetMs = clampTimerMinutes(state.plannedMinutes) * 60_000;
  const clamped = state.mode === 'timer' ? Math.min(targetMs, rawElapsed) : rawElapsed;

  return {
    ...state,
    status: clamped > 0 ? 'paused' : 'idle',
    accumulatedMs: clamped,
    segmentStartedAtMs: null,
  };
}

export function completeTimer(
  state: FocusTimerEngineState,
  nowMs: number
): FocusTimerEngineState {
  const rawElapsed = computeRawElapsedMs(state, nowMs);
  const targetMs = clampTimerMinutes(state.plannedMinutes) * 60_000;
  const finalMs = state.mode === 'timer' ? Math.min(targetMs, rawElapsed) : rawElapsed;

  return {
    ...state,
    status: 'completed',
    accumulatedMs: finalMs,
    segmentStartedAtMs: null,
    completedAtMs: nowMs,
  };
}

export function resetTimer(state: FocusTimerEngineState): FocusTimerEngineState {
  return {
    ...state,
    status: 'idle',
    accumulatedMs: 0,
    segmentStartedAtMs: null,
    sessionFirstStartedAtMs: null,
    completedAtMs: null,
    lastEyeNoticeMilestone: 0,
  };
}

export function switchTimerMode(
  state: FocusTimerEngineState,
  mode: FocusMode
): FocusTimerEngineState {
  if (state.status === 'running') return state;
  return resetTimer({ ...state, mode });
}

export function setTimerPlannedMinutes(
  state: FocusTimerEngineState,
  minutes: number
): FocusTimerEngineState {
  if (state.status === 'running') return state;
  const clamped = clampTimerMinutes(minutes);
  return resetTimer({ ...state, plannedMinutes: clamped });
}

export function extendTimerMinutes(
  state: FocusTimerEngineState,
  deltaMinutes: number,
  nowMs: number
): FocusTimerEngineState {
  if (state.mode !== 'timer') return state;
  const elapsedMin = Math.ceil(computeRawElapsedMs(state, nowMs) / 60_000);
  const minAllowed = state.status === 'idle' ? MIN_TIMER_MINUTES : Math.max(MIN_TIMER_MINUTES, elapsedMin + 1);
  const nextMinutes = Math.max(minAllowed, Math.min(MAX_TIMER_MINUTES, state.plannedMinutes + deltaMinutes));
  return {
    ...state,
    plannedMinutes: nextMinutes,
  };
}

export function markEyeNoticeSeen(
  state: FocusTimerEngineState,
  milestone: number
): FocusTimerEngineState {
  if (milestone <= state.lastEyeNoticeMilestone) return state;
  return { ...state, lastEyeNoticeMilestone: milestone };
}

/**
 * Computes exact net focused timestamps strictly excluding pause gaps and break duration.
 * Guarantees `endTimeUtc - startTimeUtc === durationMinutes * 60_000` (at least 1 minute)
 * so both `durationMinutes` and overlap-merged `computeNetFocusedMinutes` are 100% accurate.
 */
export function buildNetSessionWindow(
  state: FocusTimerEngineState,
  fallbackNowMs: number
): NetSessionWindow {
  const rawMs = computeRawElapsedMs(state, fallbackNowMs);
  const targetMs = clampTimerMinutes(state.plannedMinutes) * 60_000;
  const netMs = state.mode === 'timer' ? Math.min(targetMs, rawMs) : rawMs;
  const focusedSeconds = Math.max(1, Math.round(netMs / 1000));
  const durationMinutes = Math.max(1, Math.min(960, Math.round(focusedSeconds / 60)));

  const endMs = state.completedAtMs ?? fallbackNowMs;
  const spanMs = Math.max(60_000, durationMinutes * 60_000);
  const startMs = endMs - spanMs;

  return {
    startTimeUtc: new Date(startMs).toISOString(),
    endTimeUtc: new Date(endMs).toISOString(),
    durationMinutes,
    focusedSeconds,
  };
}

export function formatClockText(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hh = Math.floor(safe / 3600);
  const mm = String(Math.floor((safe % 3600) / 60)).padStart(2, '0');
  const ss = String(safe % 60).padStart(2, '0');
  return hh > 0 ? `${String(hh).padStart(2, '0')}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function restorePersistedTimerState(
  raw: unknown,
  nowMs: number
): FocusTimerEngineState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj.version !== 2) return null;

  const mode: FocusMode = obj.mode === 'stopwatch' || obj.mode === 'timer' ? obj.mode : 'timer';
  const plannedMinutes = clampTimerMinutes(
    typeof obj.plannedMinutes === 'number' ? obj.plannedMinutes : 25
  );
  const accumulatedMs =
    typeof obj.accumulatedMs === 'number' && Number.isFinite(obj.accumulatedMs)
      ? Math.max(0, obj.accumulatedMs)
      : 0;
  const segmentStartedAtMs =
    typeof obj.segmentStartedAtMs === 'number' && Number.isFinite(obj.segmentStartedAtMs)
      ? obj.segmentStartedAtMs
      : null;
  const sessionFirstStartedAtMs =
    typeof obj.sessionFirstStartedAtMs === 'number' && Number.isFinite(obj.sessionFirstStartedAtMs)
      ? obj.sessionFirstStartedAtMs
      : null;
  const completedAtMs =
    typeof obj.completedAtMs === 'number' && Number.isFinite(obj.completedAtMs)
      ? obj.completedAtMs
      : null;
  const lastEyeNoticeMilestone =
    typeof obj.lastEyeNoticeMilestone === 'number' && Number.isFinite(obj.lastEyeNoticeMilestone)
      ? Math.max(0, Math.floor(obj.lastEyeNoticeMilestone))
      : 0;

  let status: FocusTimerStatus =
    obj.status === 'running' || obj.status === 'paused' || obj.status === 'completed'
      ? obj.status
      : 'idle';

  // Guard against stale running sessions left open for >16h (e.g. crashed days ago)
  if (status === 'running' && segmentStartedAtMs !== null) {
    const delta = nowMs - segmentStartedAtMs;
    if (delta < 0 || delta > 16 * 3_600_000) {
      status = accumulatedMs > 0 ? 'paused' : 'idle';
      return {
        version: 2,
        mode,
        status,
        plannedMinutes,
        accumulatedMs,
        segmentStartedAtMs: null,
        sessionFirstStartedAtMs,
        completedAtMs: null,
        lastEyeNoticeMilestone,
      };
    }
  }

  const restored: FocusTimerEngineState = {
    version: 2,
    mode,
    status,
    plannedMinutes,
    accumulatedMs,
    segmentStartedAtMs: status === 'running' ? segmentStartedAtMs : null,
    sessionFirstStartedAtMs,
    completedAtMs,
    lastEyeNoticeMilestone,
  };

  // If a Smart Timer already expired while the app was closed, clamp cleanly to completed
  if (restored.mode === 'timer' && restored.status === 'running') {
    const targetMs = restored.plannedMinutes * 60_000;
    const rawElapsed = computeRawElapsedMs(restored, nowMs);
    if (rawElapsed >= targetMs) {
      return {
        ...restored,
        status: 'completed',
        accumulatedMs: targetMs,
        segmentStartedAtMs: null,
        completedAtMs:
          (restored.segmentStartedAtMs ?? nowMs) + Math.max(0, targetMs - restored.accumulatedMs),
      };
    }
  }

  return restored;
}
