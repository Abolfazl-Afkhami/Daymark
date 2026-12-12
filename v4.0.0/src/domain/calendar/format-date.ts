import { gregorianToJalali, jalaliMonthLength, jalaliToCivil } from './jalali';
import { civilToHijri, hijriMonthLength, hijriToCivil } from './hijri';
import { getDayOfWeek, toIsoCivilDate } from './civil-date';
import type { CivilDate } from './civil-date';

export type CalendarSystem = 'persian' | 'gregorian' | 'hijri';
export type AppLocale = 'fa' | 'en' | 'ar' | 'es';
export type DateFormatStyle = 'short' | 'medium' | 'long' | 'full';

export const JALALI_MONTHS: Record<AppLocale, readonly string[]> = {
  fa: ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'],
  en: ['Farvardin', 'Ordibehesht', 'Khordad', 'Tir', 'Mordad', 'Shahrivar', 'Mehr', 'Aban', 'Azar', 'Dey', 'Bahman', 'Esfand'],
  ar: ['فارفاردين', 'أرديبهشت', 'خرداد', 'تير', 'مرداد', 'شهريور', 'مهر', 'آبان', 'آذر', 'دي', 'بهمن', 'إسفند'],
  es: ['Farvardin', 'Ordibehesht', 'Jordad', 'Tir', 'Mordad', 'Shahrivar', 'Mehr', 'Aban', 'Azar', 'Dey', 'Bahman', 'Esfand'],
};

export const GREGORIAN_MONTHS: Record<AppLocale, readonly string[]> = {
  fa: ['ژانویه', 'فوریه', 'مارس', 'آوریل', 'مه', 'ژوئن', 'ژوئیه', 'اوت', 'سپتامبر', 'اکتبر', 'نوامبر', 'دسامبر'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
  es: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],
};

export const HIJRI_MONTHS: Record<AppLocale, readonly string[]> = {
  fa: ['محرم', 'صفر', 'ربیع‌الاول', 'ربیع‌الثانی', 'جمادی‌الاول', 'جمادی‌الثانی', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذی‌القعده', 'ذی‌الحجه'],
  ar: ['محرم', 'صفر', 'ربيع الأول', 'ربيع الثاني', 'جمادى الأولى', 'جمادى الثانية', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'],
  en: ['Muharram', 'Safar', 'Rabi I', 'Rabi II', 'Jumada I', 'Jumada II', 'Rajab', 'Shaban', 'Ramadan', 'Shawwal', 'Dhu al-Qadah', 'Dhu al-Hijjah'],
  es: ['Muharram', 'Safar', 'Rabi I', 'Rabi II', 'Yumada I', 'Yumada II', 'Rayab', 'Shaban', 'Ramadan', 'Shawwal', 'Du al-Qada', 'Du al-Hiyya'],
};

export const WEEKDAYS_FULL: Record<AppLocale, readonly string[]> = {
  fa: ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'],
  ar: ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  es: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
};

export const WEEKDAYS_SHORT: Record<AppLocale, readonly string[]> = {
  fa: ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'],
  ar: ['أح', 'إث', 'ثل', 'أر', 'خم', 'جم', 'سب'],
  en: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
  es: ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá'],
};

export function toPersianDigits(val: string | number): string {
  return String(val).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)] ?? d);
}

export function toArabicDigits(val: string | number): string {
  return String(val).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)] ?? d);
}

export function formatDigits(val: string | number, locale: AppLocale): string {
  if (locale === 'fa') return toPersianDigits(val);
  if (locale === 'ar') return toArabicDigits(val);
  return String(val);
}

export function getMonthNames(system: CalendarSystem, locale: AppLocale): readonly string[] {
  if (system === 'persian') return JALALI_MONTHS[locale] ?? JALALI_MONTHS.en;
  if (system === 'hijri') return HIJRI_MONTHS[locale] ?? HIJRI_MONTHS.en;
  return GREGORIAN_MONTHS[locale] ?? GREGORIAN_MONTHS.en;
}

export function getWeekdayShortNames(locale: AppLocale): readonly string[] {
  return WEEKDAYS_SHORT[locale] ?? WEEKDAYS_SHORT.en;
}

export function getWeekdayFullNames(locale: AppLocale): readonly string[] {
  return WEEKDAYS_FULL[locale] ?? WEEKDAYS_FULL.en;
}

export function formatDateBySystem(
  civilDateStr: string | null | undefined,
  calendarSystem: CalendarSystem = 'persian',
  locale: AppLocale = 'fa',
  hijriOffset: number = 0,
  formatStyle: DateFormatStyle = 'medium'
): string {
  if (!civilDateStr || civilDateStr.length < 10) return '';
  const cleanStr = civilDateStr.slice(0, 10);
  const [gy, gm, gd] = cleanStr.split('-').map(Number);
  if (!gy || !gm || !gd) return civilDateStr;

  const dow = getDayOfWeek(cleanStr);
  const weekdayName = WEEKDAYS_FULL[locale]?.[dow] ?? WEEKDAYS_FULL.en[dow] ?? '';

  let y: number;
  let m: number;
  let d: number;
  let monthName = '';

  if (calendarSystem === 'persian') {
    const [jy, jm, jd] = gregorianToJalali(gy, gm, gd);
    y = jy;
    m = jm;
    d = jd;
    monthName = JALALI_MONTHS[locale]?.[m - 1] ?? JALALI_MONTHS.en[m - 1] ?? '';
  } else if (calendarSystem === 'hijri') {
    const h = civilToHijri(cleanStr, hijriOffset);
    y = h.year;
    m = h.month;
    d = h.day;
    monthName = HIJRI_MONTHS[locale]?.[m - 1] ?? HIJRI_MONTHS.en[m - 1] ?? '';
  } else {
    y = gy;
    m = gm;
    d = gd;
    monthName = GREGORIAN_MONTHS[locale]?.[m - 1] ?? GREGORIAN_MONTHS.en[m - 1] ?? '';
  }

  let formatted = '';
  switch (formatStyle) {
    case 'short':
      formatted = `${y}/${String(m).padStart(2, '0')}/${String(d).padStart(2, '0')}`;
      break;
    case 'medium':
      formatted = `${d} ${monthName} ${y}`;
      break;
    case 'long':
    case 'full':
      formatted =
        locale === 'en' || locale === 'es'
          ? `${weekdayName}, ${monthName} ${d}, ${y}`
          : `${weekdayName}، ${d} ${monthName} ${y}`;
      break;
  }

  return formatDigits(formatted, locale);
}

export function formatShortAxisDate(
  civilDateStr: string,
  calendarSystem: CalendarSystem,
  locale: AppLocale,
  hijriOffset: number = 0
): string {
  const clean = civilDateStr.slice(0, 10);
  const [gy, gm, gd] = clean.split('-').map(Number);
  if (!gy || !gm || !gd) return clean;
  if (calendarSystem === 'persian') {
    const [, jm, jd] = gregorianToJalali(gy, gm, gd);
    return formatDigits(`${String(jm).padStart(2, '0')}/${String(jd).padStart(2, '0')}`, locale);
  }
  if (calendarSystem === 'hijri') {
    const h = civilToHijri(clean, hijriOffset);
    return formatDigits(`${String(h.month).padStart(2, '0')}/${String(h.day).padStart(2, '0')}`, locale);
  }
  return formatDigits(`${String(gm).padStart(2, '0')}/${String(gd).padStart(2, '0')}`, locale);
}

export interface CalendarCell {
  day: number;
  civilDate: CivilDate;
}

export interface CalendarMonthGrid {
  weekdayHeaders: string[];
  leadingEmptyCells: number;
  cells: CalendarCell[];
}

/**
 * Builds a properly weekday-aligned calendar grid for any of the 3 calendar systems.
 */
export function buildCalendarMonthGrid(
  system: CalendarSystem,
  viewYear: number,
  viewMonth: number,
  locale: AppLocale,
  weekStartDay: number = 6,
  hijriOffset: number = 0
): CalendarMonthGrid {
  const shortDays = WEEKDAYS_SHORT[locale] ?? WEEKDAYS_SHORT.en;
  const weekdayHeaders: string[] = [];
  for (let i = 0; i < 7; i++) {
    weekdayHeaders.push(shortDays[(weekStartDay + i) % 7] ?? '');
  }

  let daysCount: number;
  if (system === 'persian') {
    daysCount = jalaliMonthLength(viewYear, viewMonth);
  } else if (system === 'hijri') {
    daysCount = hijriMonthLength(viewYear, viewMonth, hijriOffset);
  } else {
    daysCount = new Date(Date.UTC(viewYear, viewMonth, 0)).getUTCDate();
  }

  const cells: CalendarCell[] = [];
  for (let day = 1; day <= daysCount; day++) {
    let civilDate: CivilDate;
    if (system === 'persian') {
      civilDate = jalaliToCivil(viewYear, viewMonth, day);
    } else if (system === 'hijri') {
      civilDate = hijriToCivil(viewYear, viewMonth, day, hijriOffset);
    } else {
      civilDate = toIsoCivilDate(viewYear, viewMonth, day);
    }
    cells.push({ day, civilDate });
  }

  const firstDow = cells[0] ? getDayOfWeek(cells[0].civilDate) : 0;
  const leadingEmptyCells = (firstDow - weekStartDay + 7) % 7;

  return {
    weekdayHeaders,
    leadingEmptyCells,
    cells,
  };
}
