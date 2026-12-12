import type { CivilDate } from './civil-date';
import { addCivilDays } from './civil-date';

export interface HijriDateComponents {
  year: number;
  month: number;
  day: number;
  formatted: string;
}

/**
 * Converts a Gregorian civil date (YYYY-MM-DD) to Islamic Lunar (Umm al-Qura) Hijri date,
 * applying an optional astronomical sighting offset (-2 to +2 days).
 */
export function civilToHijri(civilDate: string, offsetDays: number = 0): HijriDateComponents {
  const parts = civilDate.slice(0, 10).split('-').map(Number);
  const y = parts[0] ?? 2026;
  const m = parts[1] ?? 1;
  const d = parts[2] ?? 1;
  const baseTime = Date.UTC(y, m - 1, d, 12, 0, 0);
  const targetDate = new Date(baseTime + offsetDays * 86_400_000);

  const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  });

  const formattedParts = formatter.formatToParts(targetDate);
  const hyStr = formattedParts.find((p) => p.type === 'year')?.value ?? '1447';
  const hmStr = formattedParts.find((p) => p.type === 'month')?.value ?? '1';
  const hdStr = formattedParts.find((p) => p.type === 'day')?.value ?? '1';

  const year = parseInt(hyStr, 10);
  const month = parseInt(hmStr, 10);
  const day = parseInt(hdStr, 10);

  return {
    year,
    month,
    day,
    formatted: `${year}/${String(month).padStart(2, '0')}/${String(day).padStart(2, '0')}`,
  };
}

/**
 * Converts an Islamic Hijri date back to Gregorian civil date (YYYY-MM-DD)
 * via tabular approximation + exact local search matching civilToHijri.
 */
export function hijriToCivil(
  hYear: number,
  hMonth: number,
  hDay: number,
  offsetDays: number = 0
): CivilDate {
  const islamicDays =
    Math.floor((hYear - 1) * 354.367068) + Math.floor((hMonth - 1) * 29.5) + hDay;
  const epochUtc = Date.UTC(622, 6, 16, 12, 0, 0);
  const estTime = epochUtc + islamicDays * 86_400_000 - offsetDays * 86_400_000;

  for (let delta = -12; delta <= 12; delta++) {
    const curTime = estTime + delta * 86_400_000;
    const curCivil = new Date(curTime).toISOString().slice(0, 10) as CivilDate;
    const candidate = civilToHijri(curCivil, offsetDays);
    if (candidate.year === hYear && candidate.month === hMonth && candidate.day === hDay) {
      return curCivil;
    }
  }

  return new Date(estTime).toISOString().slice(0, 10) as CivilDate;
}

/**
 * Determines exact Hijri month length (29 or 30 days) for Umm al-Qura calendar.
 */
export function hijriMonthLength(hYear: number, hMonth: number, offsetDays: number = 0): number {
  const day1Civil = hijriToCivil(hYear, hMonth, 1, offsetDays);
  const day30Candidate = addCivilDays(day1Civil, 29);
  const check = civilToHijri(day30Candidate, offsetDays);
  return check.year === hYear && check.month === hMonth && check.day === 30 ? 30 : 29;
}
