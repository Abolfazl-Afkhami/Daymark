// src/domain/calendar/hijri.ts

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
  const [y, m, d] = civilDate.split('-').map(Number);
  const baseTime = Date.UTC(y, (m || 1) - 1, d || 1, 12, 0, 0);
  const targetTime = baseTime + offsetDays * 86_400_000;
  const targetDate = new Date(targetTime);

  const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  });

  const parts = formatter.formatToParts(targetDate);
  const hyStr = parts.find((p) => p.type === 'year')?.value || '1447';
  const hmStr = parts.find((p) => p.type === 'month')?.value || '1';
  const hdStr = parts.find((p) => p.type === 'day')?.value || '1';

  const year = parseInt(hyStr, 10);
  const month = parseInt(hmStr, 10);
  const day = parseInt(hdStr, 10);

  const formatted = `${year}/${String(month).padStart(2, '0')}/${String(day).padStart(2, '0')}`;

  return { year, month, day, formatted };
}

/**
 * Converts an Islamic Hijri date (year, month, day) back to Gregorian civil date (YYYY-MM-DD),
 * using an initial tabular approximation followed by bidirectional local search matching civilToHijri.
 */
export function hijriToCivil(
  hYear: number,
  hMonth: number,
  hDay: number,
  offsetDays: number = 0
): string {
  // Approximate days elapsed from Islamic Epoch (622-07-16)
  const islamicDays =
    Math.floor((hYear - 1) * 354.367068) + Math.floor((hMonth - 1) * 29.5) + hDay;
  const epochUtc = Date.UTC(622, 6, 16, 12, 0, 0);
  const estTime = epochUtc + islamicDays * 86_400_000 - offsetDays * 86_400_000;

  // Search window of +/- 12 days
  for (let delta = -12; delta <= 12; delta++) {
    const curTime = estTime + delta * 86_400_000;
    const curCivil = new Date(curTime).toISOString().slice(0, 10);
    const candidate = civilToHijri(curCivil, offsetDays);
    if (
      candidate.year === hYear &&
      candidate.month === hMonth &&
      candidate.day === hDay
    ) {
      return curCivil;
    }
  }

  // Fallback to closest civil date if outside exact boundary
  return new Date(estTime).toISOString().slice(0, 10);
}
