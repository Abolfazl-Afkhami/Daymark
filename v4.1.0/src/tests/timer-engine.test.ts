import { describe, expect, it } from 'vitest';
import {
  buildNetSessionWindow,
  completeTimer,
  computeTimerSnapshot,
  createInitialTimerState,
  extendTimerMinutes,
  formatClockText,
  markEyeNoticeSeen,
  pauseTimer,
  resetTimer,
  restorePersistedTimerState,
  setTimerPlannedMinutes,
  startOrResumeTimer,
} from '@/domain/sessions/timer-engine';

describe('Rebuilt Wall-Clock Smart Timer Engine (v4.1.0)', () => {
  const T0 = Date.UTC(2026, 11, 15, 10, 0, 0);

  it('tracks wall-clock elapsed and remaining accurately without interval drift', () => {
    let state = createInitialTimerState('timer', 25);
    state = startOrResumeTimer(state, T0);

    // At T0: 25:00 remaining, 0% progress
    const snap0 = computeTimerSnapshot(state, T0);
    expect(snap0.displaySeconds).toBe(1500);
    expect(formatClockText(snap0.displaySeconds)).toBe('25:00');
    expect(snap0.progressRatio).toBe(0);
    expect(snap0.isTimerCompleted).toBe(false);

    // After 1 second: 24:59 remaining
    const snap1 = computeTimerSnapshot(state, T0 + 1000);
    expect(snap1.elapsedSeconds).toBe(1);
    expect(snap1.remainingSeconds).toBe(1499);
    expect(formatClockText(snap1.displaySeconds)).toBe('24:59');

    // Simulate background throttling jump directly to 12m30s (50%)
    const snapMid = computeTimerSnapshot(state, T0 + 750_000);
    expect(snapMid.elapsedSeconds).toBe(750);
    expect(snapMid.remainingSeconds).toBe(750);
    expect(snapMid.progressPercent).toBe(50);
    expect(snapMid.isTimerCompleted).toBe(false);

    // At exact 25m completion: 00:00, 100%, completed
    const snapEnd = computeTimerSnapshot(state, T0 + 25 * 60_000);
    expect(snapEnd.displaySeconds).toBe(0);
    expect(formatClockText(snapEnd.displaySeconds)).toBe('00:00');
    expect(snapEnd.progressPercent).toBe(100);
    expect(snapEnd.isTimerCompleted).toBe(true);
  });

  it('strictly excludes pause gaps and break time from net focused duration', () => {
    let state = createInitialTimerState('timer', 25);
    // Focus for 10 minutes
    state = startOrResumeTimer(state, T0);
    state = pauseTimer(state, T0 + 10 * 60_000);

    // Pause for 40 minutes (must NOT count!)
    const afterPause = T0 + 50 * 60_000;
    const pausedSnap = computeTimerSnapshot(state, afterPause);
    expect(pausedSnap.elapsedSeconds).toBe(600);
    expect(pausedSnap.remainingSeconds).toBe(900);

    // Resume and focus remaining 15 minutes
    state = startOrResumeTimer(state, afterPause);
    const completionMs = afterPause + 15 * 60_000;
    const endSnap = computeTimerSnapshot(state, completionMs);
    expect(endSnap.isTimerCompleted).toBe(true);
    state = completeTimer(state, completionMs);

    // User takes a 10-minute break BEFORE clicking Save
    const saveMs = completionMs + 10 * 60_000;
    const sessionWindow = buildNetSessionWindow(state, saveMs);

    // Must save exactly 25 minutes, NOT 75 minutes!
    expect(sessionWindow.durationMinutes).toBe(25);
    expect(sessionWindow.focusedSeconds).toBe(1500);
    const spanMs =
      new Date(sessionWindow.endTimeUtc).getTime() -
      new Date(sessionWindow.startTimeUtc).getTime();
    expect(spanMs).toBe(25 * 60_000);
  });

  it('fires 20-minute eye care notice even after background throttling jumps past 1200s', () => {
    let state = createInitialTimerState('timer', 60);
    state = startOrResumeTimer(state, T0);

    // Jump straight to 21 minutes (1260s)
    const snap = computeTimerSnapshot(state, T0 + 1260_000);
    expect(snap.shouldShowEyeNotice).toBe(true);
    expect(snap.eyeNoticeMilestone).toBe(1);

    // Mark seen -> should not refire until 40 minutes (2400s)
    state = markEyeNoticeSeen(state, snap.eyeNoticeMilestone);
    expect(computeTimerSnapshot(state, T0 + 1300_000).shouldShowEyeNotice).toBe(false);
    expect(computeTimerSnapshot(state, T0 + 2405_000).shouldShowEyeNotice).toBe(true);
  });

  it('supports custom durations, mid-session +5m extension, reset, and safe restore', () => {
    let state = createInitialTimerState('timer', 25);
    state = setTimerPlannedMinutes(state, 18);
    expect(state.plannedMinutes).toBe(18);

    state = startOrResumeTimer(state, T0);
    state = extendTimerMinutes(state, 5, T0 + 60_000);
    expect(state.plannedMinutes).toBe(23);

    // Restore after timer expired while app was closed -> clamps cleanly to completed
    const restored = restorePersistedTimerState(state, T0 + 40 * 60_000);
    expect(restored).not.toBeNull();
    expect(restored?.status).toBe('completed');
    expect(restored?.accumulatedMs).toBe(23 * 60_000);

    // Legacy v1 payloads are discarded safely
    expect(restorePersistedTimerState({ mode: 'timer', elapsedSeconds: 500 }, T0)).toBeNull();

    // Reset clears accumulated time
    const cleared = resetTimer(state);
    expect(cleared.status).toBe('idle');
    expect(cleared.accumulatedMs).toBe(0);
  });
});
