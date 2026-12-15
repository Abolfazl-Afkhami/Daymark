export type HabitStatus = 'COMPLETED' | 'PARTIAL' | 'SKIPPED' | 'MISSED';

export type HabitDailyStatus =
  | 'COMPLETED'
  | 'PARTIAL'
  | 'SKIPPED'
  | 'UNSCHEDULED'
  | 'MISSED'
  | 'PENDING';

export function evaluateHabitCompletion(
  habitType: 'BINARY' | 'QUANTITATIVE',
  value: number,
  targetValue: number | null
): { status: HabitStatus; progressRatio: number } {
  if (habitType === 'BINARY') {
    const isDone = value >= 1;
    return {
      status: isDone ? 'COMPLETED' : 'MISSED',
      progressRatio: isDone ? 1 : 0,
    };
  }

  const target = targetValue && targetValue > 0 ? targetValue : 1;
  const ratio = Math.min(1.0, value / target);

  if (value >= target) {
    return { status: 'COMPLETED', progressRatio: ratio };
  }
  if (value > 0) {
    return { status: 'PARTIAL', progressRatio: ratio };
  }
  return { status: 'MISSED', progressRatio: 0 };
}

export function resolveHabitDailyState(params: {
  isScheduled: boolean;
  log?: { status: string; value?: number } | null;
  date: string;
  today: string;
}): HabitDailyStatus {
  if (!params.isScheduled) return 'UNSCHEDULED';

  if (params.log) {
    if (params.log.status === 'COMPLETED') return 'COMPLETED';
    if (params.log.status === 'PARTIAL') return 'PARTIAL';
    if (params.log.status === 'SKIPPED') return 'SKIPPED';
    if (params.log.status === 'MISSED') return 'MISSED';
  }

  if (params.date < params.today) return 'MISSED';
  return 'PENDING';
}
