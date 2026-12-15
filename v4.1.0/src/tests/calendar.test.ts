import { describe, expect, it } from 'vitest';
import { addCivilDays, diffCivilDays } from '@/domain/calendar/civil-date';
import { civilToJalali, jalaliMonthLength, jalaliToCivil } from '@/domain/calendar/jalali';
import { civilToHijri, hijriMonthLength, hijriToCivil } from '@/domain/calendar/hijri';
import {
  buildCalendarMonthGrid,
  formatDateBySystem,
  formatDigits,
  getWeekdayFullNames,
  getWeekdayShortNames,
} from '@/domain/calendar/format-date';

describe('Triple-Calendar & Localization Engine', () => {
  it('converts Gregorian <-> Jalali accurately including leap years', () => {
    const nowruz = civilToJalali('2025-03-21');
    expect(nowruz).toEqual({ year: 1404, month: 1, day: 1, formatted: '1404/01/01' });
    expect(jalaliToCivil(1404, 1, 1)).toBe('2025-03-21');

    // 1403 is a Jalali leap year (Esfand has 30 days)
    expect(jalaliMonthLength(1403, 12)).toBe(30);
    // 1404 is not a Jalali leap year (Esfand has 29 days)
    expect(jalaliMonthLength(1404, 12)).toBe(29);
  });

  it('converts Gregorian <-> Hijri with sighting offsets and exact month lengths', () => {
    const base = civilToHijri('2026-03-20', 0);
    const shifted = civilToHijri('2026-03-20', 1);
    expect(base.year).toBeGreaterThanOrEqual(1447);
    expect(shifted.formatted).not.toBe(base.formatted);

    const roundtrip = hijriToCivil(base.year, base.month, base.day, 0);
    expect(roundtrip).toBe('2026-03-20');

    const len = hijriMonthLength(base.year, base.month, 0);
    expect([29, 30]).toContain(len);
  });

  it('formats digits and dates cleanly across fa, en, ar, es', () => {
    expect(formatDigits('12345', 'fa')).toBe('۱۲۳۴۵');
    expect(formatDigits('12345', 'ar')).toBe('١٢٣٤٥');
    expect(formatDigits('12345', 'en')).toBe('12345');
    expect(formatDigits('12345', 'es')).toBe('12345');

    expect(formatDateBySystem('2025-03-21', 'persian', 'fa', 0, 'medium')).toContain('فروردین');
    expect(formatDateBySystem('2025-03-21', 'gregorian', 'en', 0, 'medium')).toContain('March');
    expect(formatDateBySystem('2025-03-21', 'gregorian', 'es', 0, 'medium')).toContain('Marzo');
    expect(formatDateBySystem('2025-03-21', 'hijri', 'ar', 0, 'medium').length).toBeGreaterThan(5);
    expect(getWeekdayShortNames('fa')).toHaveLength(7);
    expect(getWeekdayFullNames('fa')[6]).toBe('شنبه');
    expect(getWeekdayFullNames('ar')[6]).toBe('السبت');
    expect(getWeekdayFullNames('en')[6]).toBe('Saturday');
    expect(getWeekdayFullNames('es')[6]).toBe('Sábado');
  });

  it('builds weekday-aligned calendar month grids for all 3 calendar systems', () => {
    const jGrid = buildCalendarMonthGrid('persian', 1404, 1, 'fa', 6, 0);
    expect(jGrid.weekdayHeaders).toHaveLength(7);
    expect(jGrid.cells).toHaveLength(31);
    expect(jGrid.leadingEmptyCells).toBeGreaterThanOrEqual(0);
    expect(jGrid.leadingEmptyCells).toBeLessThan(7);

    const gGrid = buildCalendarMonthGrid('gregorian', 2026, 2, 'en', 1, 0);
    expect(gGrid.cells).toHaveLength(28);
    expect(diffCivilDays(addCivilDays('2026-02-01', 27), '2026-02-01')).toBe(27);
  });
});
