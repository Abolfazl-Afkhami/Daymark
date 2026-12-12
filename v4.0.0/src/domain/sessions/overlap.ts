export interface TimeInterval {
  start: Date | string;
  end: Date | string;
}

export function toEpoch(d: Date | string): number {
  return typeof d === 'string' ? new Date(d).getTime() : d.getTime();
}

export function checkIntervalOverlap(a: TimeInterval, b: TimeInterval): boolean {
  const startA = toEpoch(a.start);
  const endA = toEpoch(a.end);
  const startB = toEpoch(b.start);
  const endB = toEpoch(b.end);
  return startA < endB && endA > startB;
}

function mergeIntervalsMs(intervals: readonly TimeInterval[]): number {
  if (intervals.length === 0) return 0;

  const sorted = intervals
    .map((i) => ({ start: toEpoch(i.start), end: toEpoch(i.end) }))
    .filter((i) => Number.isFinite(i.start) && Number.isFinite(i.end) && i.end > i.start)
    .sort((a, b) => a.start - b.start);

  const first = sorted[0];
  if (!first) return 0;

  const merged: Array<{ start: number; end: number }> = [{ ...first }];
  for (let i = 1; i < sorted.length; i++) {
    const current = sorted[i];
    const last = merged[merged.length - 1];
    if (!current || !last) continue;
    if (current.start < last.end) {
      last.end = Math.max(last.end, current.end);
    } else {
      merged.push({ ...current });
    }
  }

  return merged.reduce((acc, curr) => acc + (curr.end - curr.start), 0);
}

export function computeNetFocusedMinutes(intervals: readonly TimeInterval[]): number {
  return Math.round(mergeIntervalsMs(intervals) / 60_000);
}

export function computeNetFocusedSeconds(intervals: readonly TimeInterval[]): number {
  return Math.round(mergeIntervalsMs(intervals) / 1000);
}
