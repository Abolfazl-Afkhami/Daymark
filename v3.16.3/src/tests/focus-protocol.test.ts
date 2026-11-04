import { describe, it, expect } from 'vitest';
import {
  computeNetFocusedMinutes,
  computeNetFocusedSeconds,
  checkIntervalOverlap,
} from '@/domain/sessions/overlap';
import {
  FOCUS_BREAK_PRESETS,
  getBreakStage,
  shouldTriggerEyeNotice,
} from '@/domain/sessions/break-protocol';

describe('Focus Engine & Rest Protocol Suite', () => {
  it('correctly calculates net focused minutes by eliminating overlap', () => {
    // Session A: 10:00 to 11:00 (60 min)
    // Session B: 10:30 to 11:30 (60 min, 30m overlap with A)
    // Total net span: 10:00 to 11:30 = 90 min (not 120 min)
    const intervals = [
      { start: '2026-03-20T10:00:00Z', end: '2026-03-20T11:00:00Z' },
      { start: '2026-03-20T10:30:00Z', end: '2026-03-20T11:30:00Z' },
    ];

    expect(checkIntervalOverlap(intervals[0]!, intervals[1]!)).toBe(true);
    expect(computeNetFocusedMinutes(intervals)).toBe(90);
    expect(computeNetFocusedSeconds(intervals)).toBe(5400);
  });

  it('verifies standard focus to break preset mappings', () => {
    const p25 = FOCUS_BREAK_PRESETS.find((p) => p.focusMinutes === 25);
    expect(p25?.breakMinutes).toBe(5);

    const p60 = FOCUS_BREAK_PRESETS.find((p) => p.focusMinutes === 60);
    expect(p60?.breakMinutes).toBe(10);

    const p90 = FOCUS_BREAK_PRESETS.find((p) => p.focusMinutes === 90);
    expect(p90?.breakMinutes).toBe(15);

    const p120 = FOCUS_BREAK_PRESETS.find((p) => p.focusMinutes === 120);
    expect(p120?.breakMinutes).toBe(25);
  });

  it('verifies the 4 break stages progression based on elapsed time', () => {
    const totalBreakSec = 600; // 10 minutes

    // Minute 0.5 (30s): Stage 1 (0% to 10%) -> clean stop & resume note
    const s1 = getBreakStage(30, totalBreakSec);
    expect(s1.stage).toBe(1);
    expect(s1.requiresResumeNote).toBe(true);

    // Minute 3 (180s): Stage 2 (10% to 50%) -> physical mobility
    const s2 = getBreakStage(180, totalBreakSec);
    expect(s2.stage).toBe(2);

    // Minute 6 (360s): Stage 3 (50% to 80%) -> hydration & visual rest
    const s3 = getBreakStage(360, totalBreakSec);
    expect(s3.stage).toBe(3);

    // Minute 9 (540s): Stage 4 (80% to 100%) -> mental calm & return preparation
    const s4 = getBreakStage(540, totalBreakSec);
    expect(s4.stage).toBe(4);
  });

  it('triggers 20-minute eye relaxation notices on sessions of 50 minutes or more', () => {
    // 60 minutes planned = 3600 seconds
    const plannedSec = 3600;

    // At 10 minutes (600s): false
    expect(shouldTriggerEyeNotice(600, plannedSec)).toBe(false);

    // At 20 minutes (1200s): true
    expect(shouldTriggerEyeNotice(1200, plannedSec)).toBe(true);

    // At 40 minutes (2400s): true
    expect(shouldTriggerEyeNotice(2400, plannedSec)).toBe(true);

    // For short sessions (e.g. 25 min = 1500s), should never trigger
    expect(shouldTriggerEyeNotice(1200, 1500)).toBe(false);
  });
});
