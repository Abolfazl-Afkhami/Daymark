export interface FocusBreakPreset {
  focusMinutes: number;
  breakMinutes: number;
  breakRangeMin: number;
  breakRangeMax: number;
}

export const FOCUS_BREAK_PRESETS: readonly FocusBreakPreset[] = [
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

export const BREAK_STAGES: readonly BreakStageInfo[] = [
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

export function shouldTriggerEyeNotice(
  elapsedFocusSeconds: number,
  totalPlannedSeconds: number
): boolean {
  if (totalPlannedSeconds < 3000) return false;
  if (elapsedFocusSeconds <= 0) return false;
  return elapsedFocusSeconds % 1200 === 0;
}

export function resolveBreakMinutesForDuration(focusMinutes: number): number {
  const exact = FOCUS_BREAK_PRESETS.find((p) => p.focusMinutes === focusMinutes);
  if (exact) return exact.breakMinutes;
  if (focusMinutes >= 105) return 25;
  if (focusMinutes >= 80) return 15;
  if (focusMinutes >= 65) return 12;
  if (focusMinutes >= 50) return 10;
  if (focusMinutes >= 38) return 8;
  return 5;
}
