import { describe, it, expect } from 'vitest';
import { gregorianToJalali, jalaliToGregorian, civilToJalali } from '@/domain/calendar/jalali';
import { civilToHijri, hijriToCivil } from '@/domain/calendar/hijri';
import { formatDateBySystem } from '@/lib/calendar/format-date';

describe('Calendar Engine Suite (TC-CAL-01..04)', () => {
  it('converts Gregorian to Jalali and back accurately', () => {
    // 2026-03-21 is 1405-01-01 (Nowruz)
    const [jy, jm, jd] = gregorianToJalali(2026, 3, 21);
    expect(jy).toBe(1405);
    expect(jm).toBe(1);
    expect(jd).toBe(1);

    const [gy, gm, gd] = jalaliToGregorian(1405, 1, 1);
    expect(gy).toBe(2026);
    expect(gm).toBe(3);
    expect(gd).toBe(21);
  });

  it('converts Gregorian to Hijri (Umm al-Qura) with offset and back accurately', () => {
    const civil = '2026-03-20';
    const hijri0 = civilToHijri(civil, 0);
    expect(hijri0.year).toBe(1447);
    expect(hijri0.month).toBe(10);
    expect(hijri0.day).toBe(1);

    const backCivil = hijriToCivil(hijri0.year, hijri0.month, hijri0.day, 0);
    expect(backCivil).toBe(civil);

    // Test with +1 day astronomical offset
    const hijriPlus1 = civilToHijri(civil, 1);
    expect(hijriPlus1.day).toBe(2);
    const backPlus1 = hijriToCivil(hijriPlus1.year, hijriPlus1.month, hijriPlus1.day, 1);
    expect(backPlus1).toBe(civil);
  });

  it('formats dates consistently across all 4 locales and calendar systems', () => {
    const testDate = '2026-03-21';

    // Persian calendar in Persian locale
    const faPersian = formatDateBySystem(testDate, 'persian', 'fa', 0, 'medium');
    expect(faPersian).toContain('۱ فروردین ۱۴۰۵');

    // Persian calendar in English locale
    const enPersian = formatDateBySystem(testDate, 'persian', 'en', 0, 'medium');
    expect(enPersian).toBe('1 Farvardin 1405');

    // Hijri calendar in Arabic locale
    const arHijri = formatDateBySystem(testDate, 'hijri', 'ar', 0, 'medium');
    expect(arHijri).toContain('شوال');

    // Gregorian calendar in Spanish locale
    const esGregorian = formatDateBySystem(testDate, 'gregorian', 'es', 0, 'medium');
    expect(esGregorian).toBe('21 Marzo 2026');
  });
});
