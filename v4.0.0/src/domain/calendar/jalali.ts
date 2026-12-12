import * as jalaali from 'jalaali-js';
import type { CivilDate } from './civil-date';
import { toIsoCivilDate } from './civil-date';

export function gregorianToJalali(gy: number, gm: number, gd: number): [number, number, number] {
  const res = jalaali.toJalaali(gy, gm, gd);
  return [res.jy, res.jm, res.jd];
}

export function jalaliToGregorian(jy: number, jm: number, jd: number): [number, number, number] {
  const res = jalaali.toGregorian(jy, jm, jd);
  return [res.gy, res.gm, res.gd];
}

export function jalaliToCivil(jy: number, jm: number, jd: number): CivilDate {
  const [gy, gm, gd] = jalaliToGregorian(jy, jm, jd);
  return toIsoCivilDate(gy, gm, gd);
}

export function jalaliMonthLength(jy: number, jm: number): number {
  return jalaali.jalaaliMonthLength(jy, jm);
}

export function civilToJalali(civilDate: string): {
  year: number;
  month: number;
  day: number;
  formatted: string;
} {
  const parts = civilDate.slice(0, 10).split('-').map(Number);
  const gy = parts[0] ?? 2026;
  const gm = parts[1] ?? 1;
  const gd = parts[2] ?? 1;
  const [jy, jm, jd] = gregorianToJalali(gy, gm, gd);
  return {
    year: jy,
    month: jm,
    day: jd,
    formatted: `${jy}/${String(jm).padStart(2, '0')}/${String(jd).padStart(2, '0')}`,
  };
}

export function formatCivilDateToJalali(civilDate: CivilDate | string): string {
  return civilToJalali(civilDate).formatted;
}
