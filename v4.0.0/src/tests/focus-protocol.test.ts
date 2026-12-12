import { describe, expect, it } from 'vitest';
import {
  checkIntervalOverlap,
  computeNetFocusedMinutes,
  computeNetFocusedSeconds,
} from '@/domain/sessions/overlap';
import {
  getBreakStage,
  resolveBreakMinutesForDuration,
  shouldTriggerEyeNotice,
} from '@/domain/sessions/break-protocol';

describe('Focus Overlap & Active Break Protocol', () => {
  it('merges overlapping focus intervals without double-counting', () => {
    const intervals = [
      { start: '2026-03-10T08:00:00Z', end: '2026-03-10T09:00:00Z' },
      { start: '2026-03-10T08:30:00Z', end: '2026-03-10T09:30:00Z' },
      { start: '2026-03-10T10:00:00Z', end: '2026-03-10T10:30:00Z' },
    ];
    expect(checkIntervalOverlap(intervals[0]!, intervals[1]!)).toBe(true);
    expect(checkIntervalOverlap(intervals[1]!, intervals[2]!)).toBe(false);
    expect(computeNetFocusedMinutes(intervals)).toBe(120); // 90m merged + 30m
    expect(computeNetFocusedSeconds(intervals)).toBe(7200);
  });

  it('resolves break duration presets, 4 break stages, and 20-min eye notice', () => {
    expect(resolveBreakMinutesForDuration(25)).toBe(5);
    expect(resolveBreakMinutesForDuration(60)).toBe(10);
    expect(resolveBreakMinutesForDuration(90)).toBe(15);
    expect(resolveBreakMinutesForDuration(120)).toBe(25);

    expect(getBreakStage(10, 600).stage).toBe(1);
    expect(getBreakStage(150, 600).stage).toBe(2);
    expect(getBreakStage(360, 600).stage).toBe(3);
    expect(getBreakStage(540, 600).stage).toBe(4);

    // Eye care 20-20-20 triggers on sessions >= 50m (3000s) every 20m (1200s)
    expect(shouldTriggerEyeNotice(1200, 1500)).toBe(false);
    expect(shouldTriggerEyeNotice(1200, 3600)).toBe(true);
    expect(shouldTriggerEyeNotice(1201, 3600)).toBe(false);
  });
});
