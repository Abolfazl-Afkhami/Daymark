// src/lib/calendar/format-date.ts
import { gregorianToJalali } from '@/domain/calendar/jalali';
import { civilToHijri } from '@/domain/calendar/hijri';

export type CalendarSystem = 'persian' | 'gregorian' | 'hijri';
export type AppLocale = 'fa' | 'en' | 'ar' | 'es';
export type DateFormatStyle = 'short' | 'medium' | 'long' | 'full';

const JALALI_MONTHS: Record<AppLocale, string[]> = {
  fa: ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'],
  en: ['Farvardin', 'Ordibehesht', 'Khordad', 'Tir', 'Mordad', 'Shahrivar', 'Mehr', 'Aban', 'Azar', 'Dey', 'Bahman', 'Esfand'],
  ar: ['فارفاردين', 'أرديبهشت', 'خرداد', 'تير', 'مرداد', 'شهريور', 'مهر', 'آبان', 'آذر', 'دي', 'بهمن', 'إسفند'],
  es: ['Farvardin', 'Ordibehesht', 'Jordad', 'Tir', 'Mordad', 'Shahrivar', 'Mehr', 'Aban', 'Azar', 'Dey', 'Bahman', 'Esfand'],
};

const GREGORIAN_MONTHS: Record<AppLocale, string[]> = {
  fa: ['ژانویه', 'فوریه', 'مارس', 'آوریل', 'مه', 'ژوئن', 'ژوئیه', 'اوت', 'سپتامبر', 'اکتبر', 'نوامبر', 'دسامبر'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
  es: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],
};

const HIJRI_MONTHS: Record<AppLocale, string[]> = {
  fa: ['محرم', 'صفر', 'ربیع‌الاول', 'ربیع‌الثانی', 'جمادی‌الاول', 'جمادی‌الثانی', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذی‌القعده', 'ذی‌الحجه'],
  ar: ['محرم', 'صفر', 'ربيع الأول', 'ربيع الثاني', 'جمادى الأولى', 'جمادى الثانية', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'],
  en: ['Muharram', 'Safar', 'Rabi I', 'Rabi II', 'Jumada I', 'Jumada II', 'Rajab', 'Shaban', 'Ramadan', 'Shawwal', 'Dhu al-Qadah', 'Dhu al-Hijjah'],
  es: ['Muharram', 'Safar', 'Rabi I', 'Rabi II', 'Yumada I', 'Yumada II', 'Rayab', 'Shaban', 'Ramadan', 'Shawwal', 'Du al-Qada', 'Du al-Hiyya'],
};

const WEEKDAYS: Record<AppLocale, string[]> = {
  fa: ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'],
  ar: ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  es: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
};

export function toPersianDigits(val: string | number): string {
  return String(val).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]!);
}

export function toArabicDigits(val: string | number): string {
  return String(val).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]!);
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

  const dateObj = new Date(Date.UTC(gy, gm - 1, gd, 12, 0, 0));
  const dow = dateObj.getUTCDay();
  const weekdayName = WEEKDAYS[locale]?.[dow] ?? WEEKDAYS.en[dow];

  let y: number;
  let m: number;
  let d: number;
  let monthName = '';

  if (calendarSystem === 'persian') {
    const [jy, jm, jd] = gregorianToJalali(gy, gm, gd);
    y = jy;
    m = jm;
    d = jd;
    monthName = JALALI_MONTHS[locale]?.[m - 1] ?? JALALI_MONTHS.en[m - 1]!;
  } else if (calendarSystem === 'hijri') {
    const h = civilToHijri(cleanStr, hijriOffset);
    y = h.year;
    m = h.month;
    d = h.day;
    monthName = HIJRI_MONTHS[locale]?.[m - 1] ?? HIJRI_MONTHS.en[m - 1]!;
  } else {
    y = gy;
    m = gm;
    d = gd;
    monthName = GREGORIAN_MONTHS[locale]?.[m - 1] ?? GREGORIAN_MONTHS.en[m - 1]!;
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
      formatted = `${weekdayName}، ${d} ${monthName} ${y}`;
      if (locale === 'en' || locale === 'es') {
        formatted = `${weekdayName}, ${monthName} ${d}, ${y}`;
      }
      break;
  }

  if (locale === 'fa') {
    return toPersianDigits(formatted);
  } else if (locale === 'ar') {
    return toArabicDigits(formatted);
  }
  return formatted;
}

export const formatAppDate = formatDateBySystem;
