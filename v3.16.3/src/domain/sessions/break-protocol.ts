// src/domain/sessions/break-protocol.ts

export interface FocusBreakPreset {
  focusMinutes: number;
  breakMinutes: number;
  breakRangeMin: number;
  breakRangeMax: number;
}

export const FOCUS_BREAK_PRESETS: FocusBreakPreset[] = [
  { focusMinutes: 25, breakMinutes: 5, breakRangeMin: 5, breakRangeMax: 5 },
  { focusMinutes: 30, breakMinutes: 5, breakRangeMin: 5, breakRangeMax: 5 },
  { focusMinutes: 45, breakMinutes: 8, breakRangeMin: 7, breakRangeMax: 10 },
  { focusMinutes: 60, breakMinutes: 10, breakRangeMin: 10, breakRangeMax: 10 },
  { focusMinutes: 75, breakMinutes: 12, breakRangeMin: 10, breakRangeMax: 15 },
  { focusMinutes: 90, breakMinutes: 15, breakRangeMin: 15, breakRangeMax: 20 },
  { focusMinutes: 120, breakMinutes: 25, breakRangeMin: 20, breakRangeMax: 30 },
];

export interface BreakStageInfo {
  stage: 1 | 2 | 3 | 4;
  titleKey: string;
  descKey: string;
  ratioStart: number;
  ratioEnd: number;
  requiresResumeNote: boolean;
}

export const BREAK_STAGES: BreakStageInfo[] = [
  {
    stage: 1,
    titleKey: 'break.stage1_title',
    descKey: 'break.stage1_desc',
    ratioStart: 0,
    ratioEnd: 0.1,
    requiresResumeNote: true,
  },
  {
    stage: 2,
    titleKey: 'break.stage2_title',
    descKey: 'break.stage2_desc',
    ratioStart: 0.1,
    ratioEnd: 0.5,
    requiresResumeNote: false,
  },
  {
    stage: 3,
    titleKey: 'break.stage3_title',
    descKey: 'break.stage3_desc',
    ratioStart: 0.5,
    ratioEnd: 0.8,
    requiresResumeNote: false,
  },
  {
    stage: 4,
    titleKey: 'break.stage4_title',
    descKey: 'break.stage4_desc',
    ratioStart: 0.8,
    ratioEnd: 1.0,
    requiresResumeNote: false,
  },
];

/**
 * Returns the current active break stage (1 to 4) based on elapsed break time.
 */
export function getBreakStage(
  elapsedBreakSeconds: number,
  totalBreakSeconds: number
): BreakStageInfo {
  if (totalBreakSeconds <= 0) return BREAK_STAGES[0]!;
  const ratio = Math.max(0, Math.min(1.0, elapsedBreakSeconds / totalBreakSeconds));

  if (ratio < 0.1) return BREAK_STAGES[0]!;
  if (ratio < 0.5) return BREAK_STAGES[1]!;
  if (ratio < 0.8) return BREAK_STAGES[2]!;
  return BREAK_STAGES[3]!;
}

/**
 * Checks if 20-minute eye relaxation notice should trigger.
 * If planned session >= 50 minutes (3000s), triggers on every 20m (1200s) boundary.
 */
export function shouldTriggerEyeNotice(
  elapsedFocusSeconds: number,
  totalPlannedSeconds: number
): boolean {
  if (totalPlannedSeconds < 3000) return false;
  if (elapsedFocusSeconds <= 0) return false;
  return elapsedFocusSeconds % 1200 === 0;
}
