import { useMemo, useState, useEffect } from 'react';
import * as RadixPopover from '@radix-ui/react-popover';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  buildCalendarMonthGrid,
  formatDateBySystem,
  formatDigits,
  getMonthNames,
} from '@/domain/calendar/format-date';
import type { CalendarSystem } from '@/domain/calendar/format-date';
import { civilToJalali } from '@/domain/calendar/jalali';
import { civilToHijri } from '@/domain/calendar/hijri';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';

interface DatePickerProps {
  value: string; // YYYY-MM-DD or ''
  onChange: (isoDate: string) => void;
  calendarSystem?: CalendarSystem;
  hijriOffset?: number;
  weekStartDay?: number;
  todayCivilDate?: string;
  placeholder?: string;
  allowClear?: boolean;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
}

function resolveViewYearMonth(
  iso: string,
  system: CalendarSystem,
  hijriOffset: number
): { year: number; month: number } {
  const safe = iso && iso.length >= 10 ? iso.slice(0, 10) : new Date().toISOString().slice(0, 10);
  if (system === 'persian') {
    const j = civilToJalali(safe);
    return { year: j.year, month: j.month };
  }
  if (system === 'hijri') {
    const h = civilToHijri(safe, hijriOffset);
    return { year: h.year, month: h.month };
  }
  const [gy, gm] = safe.split('-').map(Number);
  return { year: gy || 2026, month: gm || 1 };
}

/**
 * Custom graphical Triple-Calendar DatePicker rendered in a collision-aware Radix Popover.
 * Eliminates raw native <input type="date"> across Jalali, Gregorian, and Hijri calendars.
 */
export function DatePicker({
  value,
  onChange,
  calendarSystem = 'persian',
  hijriOffset = 0,
  weekStartDay = 6,
  todayCivilDate,
  placeholder,
  allowClear = false,
  disabled = false,
  className,
  ariaLabel,
}: DatePickerProps) {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [activeCal, setActiveCal] = useState<CalendarSystem>(calendarSystem);

  const fallbackToday = todayCivilDate || new Date().toISOString().slice(0, 10);
  const initialYM = resolveViewYearMonth(value || fallbackToday, activeCal, hijriOffset);
  const [viewYear, setViewYear] = useState(initialYM.year);
  const [viewMonth, setViewMonth] = useState(initialYM.month);

  useEffect(() => {
    setActiveCal(calendarSystem);
  }, [calendarSystem]);

  useEffect(() => {
    const ym = resolveViewYearMonth(value || fallbackToday, activeCal, hijriOffset);
    setViewYear(ym.year);
    setViewMonth(ym.month);
  }, [activeCal, value, fallbackToday, hijriOffset]);

  const grid = useMemo(
    () => buildCalendarMonthGrid(activeCal, viewYear, viewMonth, locale, weekStartDay, hijriOffset),
    [activeCal, viewYear, viewMonth, locale, weekStartDay, hijriOffset]
  );

  const monthNames = getMonthNames(activeCal, locale);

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

  const formattedDisplay = value
    ? formatDateBySystem(value, activeCal, locale, hijriOffset, 'medium')
    : '';

  return (
    <RadixPopover.Root open={open} onOpenChange={setOpen}>
      <div className={cn('relative flex items-center w-full', className)}>
        <RadixPopover.Trigger asChild>
          <button
            type="button"
            disabled={disabled}
            aria-label={ariaLabel ?? t.common.selectDate}
            className={cn(
              'flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-border-subtle bg-canvas px-3.5 text-sm text-text-main shadow-xs transition-all',
              'hover:border-border-strong focus:outline-none focus:ring-2 focus:ring-accent/35 focus:border-accent',
              'disabled:opacity-50 disabled:cursor-not-allowed'
            )}
          >
            <span className="flex items-center gap-2 min-w-0 truncate">
              <CalendarIcon className="w-4 h-4 text-accent shrink-0" />
              <span className={cn('truncate', value ? 'font-medium text-text-main' : 'text-text-muted')}>
                {value ? formattedDisplay : placeholder ?? t.common.selectDate}
              </span>
            </span>
          </button>
        </RadixPopover.Trigger>

        {allowClear && value && !disabled && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange('');
            }}
            className="absolute end-2.5 p-1 rounded-md text-text-muted hover:text-text-main hover:bg-elevated transition-colors"
            title={t.common.clearDate}
            aria-label={t.common.clearDate}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <RadixPopover.Portal>
        <RadixPopover.Content
          sideOffset={6}
          collisionPadding={12}
          align="start"
          className="dm-popover-content z-[105] w-72 rounded-2xl border border-border-strong bg-overlay backdrop-blur-md p-3.5 text-xs text-text-main shadow-popover"
        >
          {/* Month / Year Navigation */}
          <div className="flex items-center justify-between gap-2 mb-3">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1.5 rounded-lg hover:bg-elevated text-text-muted hover:text-text-main transition-colors"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
            </button>

            <div className="font-display font-bold text-sm text-text-main tabular-nums">
              {monthNames[viewMonth - 1]} {formatDigits(viewYear, locale)}
            </div>

            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1.5 rounded-lg hover:bg-elevated text-text-muted hover:text-text-main transition-colors"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4 rtl:rotate-180" />
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
            {grid.weekdayHeaders.map((wd, idx) => (
              <div
                key={idx}
                className="text-[10px] font-bold text-text-muted py-1 uppercase"
              >
                {wd}
              </div>
            ))}
          </div>

          {/* Aligned Calendar Grid */}
          <div className="grid grid-cols-7 gap-1 text-center font-mono tabular-nums">
            {Array.from({ length: grid.leadingEmptyCells }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-8" />
            ))}
            {grid.cells.map((cell) => {
              const isSelected = cell.civilDate === value;
              const isToday = cell.civilDate === fallbackToday;
              return (
                <button
                  key={cell.civilDate}
                  type="button"
                  onClick={() => {
                    onChange(cell.civilDate);
                    setOpen(false);
                  }}
                  className={cn(
                    'h-8 rounded-lg text-xs transition-all flex items-center justify-center',
                    isSelected
                      ? 'bg-accent text-white font-bold shadow-xs'
                      : isToday
                      ? 'bg-accent-soft text-accent font-bold ring-1 ring-accent/40'
                      : 'text-text-main hover:bg-elevated'
                  )}
                >
                  {formatDigits(cell.day, locale)}
                </button>
              );
            })}
          </div>

          {/* Footer: Today + Triple Calendar Switcher */}
          <div className="mt-3 pt-2.5 border-t border-border-subtle flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                onChange(fallbackToday);
                setOpen(false);
              }}
              className="px-2 py-1 rounded-lg text-[11px] font-bold text-accent hover:bg-accent-soft transition-colors"
            >
              {t.common.today}
            </button>

            <div className="flex items-center gap-1 bg-elevated p-0.5 rounded-lg border border-border-subtle">
              {(
                [
                  { id: 'persian', label: t.calendar.persianShort },
                  { id: 'gregorian', label: t.calendar.gregorianShort },
                  { id: 'hijri', label: t.calendar.hijriShort },
                ] as const
              ).map((cal) => (
                <button
                  key={cal.id}
                  type="button"
                  onClick={() => setActiveCal(cal.id)}
                  className={cn(
                    'px-2 py-0.5 rounded-md text-[10px] font-semibold transition-colors',
                    activeCal === cal.id
                      ? 'bg-accent text-white shadow-xs'
                      : 'text-text-muted hover:text-text-main'
                  )}
                >
                  {cal.label}
                </button>
              ))}
            </div>
          </div>
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );
}
