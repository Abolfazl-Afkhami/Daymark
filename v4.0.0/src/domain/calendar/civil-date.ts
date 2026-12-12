export type CivilDate = `${number}-${number}-${number}`;

export function isValidCivilDate(value: string): value is CivilDate {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number) as [number, number, number];
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/**
 * Computes the logical "today" CivilDate for a given instant,
 * respecting the user's IANA timeZone and dayRolloverHour (0..6 AM).
 */
export function getLogicalToday(
  nowUtc: Date = new Date(),
  timeZone: string = 'Asia/Tehran',
  dayRolloverHour: number = 4
): CivilDate {
  const safeRollover = Math.max(0, Math.min(6, dayRolloverHour));
  const shiftedInstant = new Date(nowUtc.getTime() - safeRollover * 3_600_000);
  let safeTz = timeZone;
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: safeTz }).format(shiftedInstant);
  } catch {
    safeTz = 'UTC';
  }
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: safeTz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(shiftedInstant);

  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}` as CivilDate;
}

/**
 * Pure UTC-noon calendar day arithmetic (immune to DST shifts).
 */
export function addCivilDays(dateStr: CivilDate | string, days: number): CivilDate {
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number) as [number, number, number];
  const utcNoon = Date.UTC(y, m - 1, d, 12, 0, 0);
  const target = new Date(utcNoon + days * 86_400_000);
  return target.toISOString().slice(0, 10) as CivilDate;
}

export const addDaysToCivilDate = addCivilDays;

export function diffCivilDays(a: CivilDate | string, b: CivilDate | string): number {
  const [y1, m1, d1] = a.slice(0, 10).split('-').map(Number) as [number, number, number];
  const [y2, m2, d2] = b.slice(0, 10).split('-').map(Number) as [number, number, number];
  const msA = Date.UTC(y1, m1 - 1, d1, 12, 0, 0);
  const msB = Date.UTC(y2, m2 - 1, d2, 12, 0, 0);
  return Math.round((msA - msB) / 86_400_000);
}

/** Returns 0 = Sunday .. 6 = Saturday */
export function getDayOfWeek(dateStr: CivilDate | string): number {
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).getUTCDay();
}

export function toIsoCivilDate(gy: number, gm: number, gd: number): CivilDate {
  return `${String(gy).padStart(4, '0')}-${String(gm).padStart(2, '0')}-${String(gd).padStart(2, '0')}` as CivilDate;
}
