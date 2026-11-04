import { useI18n } from '@/lib/i18n';
// src/components/ui/DatePickerPopover.tsx
import React, { useState, useEffect, useRef } from 'react';
import * as jalaali from 'jalaali-js';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import {
  CalendarSystem,
  AppLocale,
  formatDateBySystem,
  toPersianDigits,
  toArabicDigits,
} from '@/lib/calendar/format-date';
import { civilToHijri, hijriToCivil } from '@/domain/calendar/hijri';

interface DatePickerPopoverProps {
  value: string; // YYYY-MM-DD
  onChange?: (date: string) => void;
  name?: string;
  label?: string;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  calendarSystem?: CalendarSystem;
  locale?: AppLocale;
  className?: string;
}

export function DatePickerPopover({
  value,
  onChange,
  name,
  label,
  required,
  disabled,
  placeholder,

  calendarSystem = 'persian',
  locale = 'fa',
  className = '',
}: DatePickerPopoverProps) {
  const { t, locale: ctxLocale } = useI18n();
  const activeLocale = locale || ctxLocale;
  const resolvedPlaceholder = placeholder || t('common.selectDate');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedCivil = value || new Date().toISOString().slice(0, 10);
  const [parts, setParts] = useState(() => {
    const p = selectedCivil.split('-').map(Number);
    return { gy: p[0] || 2026, gm: p[1] || 1, gd: p[2] || 1 };
  });

  useEffect(() => {
    if (value) {
      const p = value.split('-').map(Number);
      setParts({ gy: p[0] || 2026, gm: p[1] || 1, gd: p[2] || 1 });
    }
  }, [value]);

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
    onChange?.(iso);
    setOpen(false);
  };

  const formattedDisplay = formatDateBySystem(selectedCivil, calendarSystem, locale, 0, 'medium');

  return (
    <div className={`relative inline-block w-full ${className}`} ref={containerRef}>
      {label && (
        <label className="block text-xs font-semibold text-text-muted mb-1">
          {label}
          {required && <span className="text-red-500 ms-1">*</span>}
        </label>
      )}

      {name && <input type="hidden" name={name} value={value} />}

      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-border-subtle bg-canvas hover:border-accent text-sm text-text-main transition-colors focus:outline-none focus:ring-1 focus:ring-accent disabled:opacity-50"
      >
        <span className="truncate">{value ? formattedDisplay : resolvedPlaceholder}</span>
        <CalendarIcon className="w-4 h-4 text-text-muted shrink-0" />
      </button>

      {open && (
        <div className="absolute z-50 mt-1 p-3 bg-surface border border-border-subtle rounded-xl shadow-xl w-64 text-xs font-sans start-0">
          <div className="flex justify-between items-center mb-2">
            <span className="font-bold text-text-main">
              {formatDateBySystem(selectedCivil, calendarSystem, locale, 0, 'full')}
            </span>
            <button
              type="button"
              onClick={() => commitDate(new Date().toISOString().slice(0, 10))}
              className="p-1 hover:bg-elevated rounded text-accent"
              title={t('nav.today')}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="pt-2 border-t border-border-subtle flex justify-end">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-2.5 py-1 text-xs bg-accent text-white rounded-md font-medium"
            >
              {t('common.confirm')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
