import { useI18n } from '@/lib/i18n';
// src/components/ui/DatePickerDropdown.tsx
import React, { useState, useEffect, useRef } from 'react';
import * as jalaali from 'jalaali-js';
import {
  Calendar as CalendarIcon,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import {
  CalendarSystem,
  AppLocale,
  formatDateBySystem,
  toPersianDigits,
  toArabicDigits,
} from '@/lib/calendar/format-date';
import { civilToHijri, hijriToCivil } from '@/domain/calendar/hijri';

interface DatePickerDropdownProps {
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (isoDate: string) => void;
  calendarSystem?: CalendarSystem;
  locale?: AppLocale;
  placeholder?: string;
  className?: string;
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function parseIso(iso: string): [number, number, number] {
  const parts = iso.slice(0, 10).split('-').map(Number);
  if (parts.length === 3 && parts[0] && parts[1] && parts[2]) {
    return [parts[0], parts[1], parts[2]];
  }
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()];
}

function toIsoString(gy: number, gm: number, gd: number): string {
  return `${gy}-${String(gm).padStart(2, '0')}-${String(gd).padStart(2, '0')}`;
}

const FA_MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const HIJRI_MONTHS = ['محرم', 'صفر', 'ربیع‌الاول', 'ربیع‌الثانی', 'جمادی‌الاول', 'جمادی‌الثانی', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذی‌القعده', 'ذی‌الحجه'];

export function DatePickerDropdown({
  name,
  value: controlledValue,
  defaultValue,
  onChange,
  calendarSystem: initialCalSystem = 'persian',
  locale = 'fa',
  placeholder,

  className = '',
}: DatePickerDropdownProps) {
  const { t, locale: ctxLocale } = useI18n();
  const activeLocale = locale || ctxLocale;
  const resolvedPlaceholder = placeholder || t('common.selectDate');
  const [internalValue, setInternalValue] = useState<string>(
    controlledValue ?? defaultValue ?? getTodayIso()
  );
  const selectedIso = controlledValue !== undefined ? controlledValue : internalValue;

  const [calMode, setCalMode] = useState<CalendarSystem>(initialCalSystem);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const [gy, gm, gd] = parseIso(selectedIso || getTodayIso());
  const initialJalali = jalaali.toJalaali(gy, gm, gd);
  const initialHijri = civilToHijri(toIsoString(gy, gm, gd));

  const [viewYear, setViewYear] = useState<number>(
    calMode === 'persian' ? initialJalali.jy : calMode === 'hijri' ? initialHijri.year : gy
  );
  const [viewMonth, setViewMonth] = useState<number>(
    calMode === 'persian' ? initialJalali.jm : calMode === 'hijri' ? initialHijri.month : gm
  );

  useEffect(() => {
    setCalMode(initialCalSystem);
  }, [initialCalSystem]);

  useEffect(() => {
    const [cy, cm, cd] = parseIso(selectedIso || getTodayIso());
    const iso = toIsoString(cy, cm, cd);
    if (calMode === 'persian') {
      const j = jalaali.toJalaali(cy, cm, cd);
      setViewYear(j.jy);
      setViewMonth(j.jm);
    } else if (calMode === 'hijri') {
      const h = civilToHijri(iso);
      setViewYear(h.year);
      setViewMonth(h.month);
    } else {
      setViewYear(cy);
      setViewMonth(cm);
    }
  }, [calMode, selectedIso]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const commitDate = (iso: string) => {
    if (controlledValue === undefined) {
      setInternalValue(iso);
    }
    onChange?.(iso);
    setOpen(false);
  };

  const daysInCurrentMonth = (): number => {
    if (calMode === 'persian') {
      return jalaali.jalaaliMonthLength(viewYear, viewMonth);
    }
    if (calMode === 'hijri') {
      return 30;
    }
    return new Date(viewYear, viewMonth, 0).getDate();
  };

  const getMonthName = (m: number): string => {
    if (calMode === 'persian') return FA_MONTHS[m - 1] || '';
    if (calMode === 'hijri') return HIJRI_MONTHS[m - 1] || '';
    return EN_MONTHS[m - 1] || '';
  };

  const formatDigit = (num: number | string): string => {
    if (locale === 'fa') return toPersianDigits(num);
    if (locale === 'ar') return toArabicDigits(num);
    return String(num);
  };

  const handlePrevMonth = () => {
    if (viewMonth === 1) {
      setViewYear((y) => y - 1);
      setViewMonth(12);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 12) {
      setViewYear((y) => y + 1);
      setViewMonth(1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (day: number) => {
    if (calMode === 'persian') {
      const g = jalaali.toGregorian(viewYear, viewMonth, day);
      commitDate(toIsoString(g.gy, g.gm, g.gd));
    } else if (calMode === 'hijri') {
      const civil = hijriToCivil(viewYear, viewMonth, day);
      commitDate(civil);
    } else {
      commitDate(toIsoString(viewYear, viewMonth, day));
    }
  };

  const displayFormatted = formatDateBySystem(selectedIso, calMode, locale, 0, 'medium');

  return (
    <div className={`relative inline-block text-start ${className}`} ref={containerRef}>
      {name && <input type="hidden" name={name} value={selectedIso} />}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2 px-3 py-2 text-xs font-medium border rounded-lg bg-surface border-border-subtle hover:border-accent text-text-main transition-colors focus:outline-none focus:ring-1 focus:ring-accent"
      >
        <CalendarIcon className="w-3.5 h-3.5 text-accent shrink-0" />
        <span>{selectedIso ? displayFormatted : resolvedPlaceholder}</span>
      </button>

      {open && (
        <div className="absolute z-50 mt-1 p-3 bg-surface border border-border-subtle rounded-xl shadow-xl w-64 text-xs font-sans">
          <div className="flex items-center justify-between mb-2">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1 hover:bg-elevated rounded text-text-muted hover:text-text-main"
            >
              <ChevronRight className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
            </button>
            <div className="font-bold text-text-main">
              {getMonthName(viewMonth)} {formatDigit(viewYear)}
            </div>
            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1 hover:bg-elevated rounded text-text-muted hover:text-text-main"
            >
              <ChevronLeft className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {Array.from({ length: daysInCurrentMonth() }, (_, i) => i + 1).map((day) => {
              let dayIso = '';
              if (calMode === 'persian') {
                const g = jalaali.toGregorian(viewYear, viewMonth, day);
                dayIso = toIsoString(g.gy, g.gm, g.gd);
              } else if (calMode === 'hijri') {
                dayIso = hijriToCivil(viewYear, viewMonth, day);
              } else {
                dayIso = toIsoString(viewYear, viewMonth, day);
              }

              const isSelected = dayIso === selectedIso;
              const isToday = dayIso === getTodayIso();

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleSelectDay(day)}
                  className={`p-1.5 rounded text-xs transition-colors ${
                    isSelected
                      ? 'bg-accent text-white font-bold'
                      : isToday
                      ? 'bg-accent/15 text-accent font-semibold'
                      : 'hover:bg-elevated text-text-main'
                  }`}
                >
                  {formatDigit(day)}
                </button>
              );
            })}
          </div>

          <div className="mt-2 pt-2 border-t border-border-subtle flex justify-between items-center text-[10px]">
            <button
              type="button"
              onClick={() => commitDate(getTodayIso())}
              className="text-accent hover:underline font-semibold"
            >
              {t('nav.today')}
            </button>
            <div className="flex gap-1">
              {(['persian', 'gregorian', 'hijri'] as CalendarSystem[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setCalMode(m)}
                  className={`px-1.5 py-0.5 rounded ${
                    calMode === m ? 'bg-accent text-white' : 'text-text-muted hover:bg-elevated'
                  }`}
                >
                  {m === 'persian' ? 'ش' : m === 'hijri' ? 'ق' : 'م'}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
