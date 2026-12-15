import { useEffect, useMemo, useState } from 'react';
import * as RadixPopover from '@radix-ui/react-popover';
import {
  Calendar as CalendarIcon,
  CalendarRange,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';
import {
  addCivilDays,
  diffCivilDays,
  getDayOfWeek,
  toIsoCivilDate,
} from '@/domain/calendar/civil-date';
import {
  buildCalendarMonthGrid,
  formatDateBySystem,
  formatDigits,
  getMonthNames,
} from '@/domain/calendar/format-date';
import type { CalendarSystem } from '@/domain/calendar/format-date';
import { civilToJalali, jalaliMonthLength, jalaliToCivil } from '@/domain/calendar/jalali';
import { civilToHijri, hijriMonthLength, hijriToCivil } from '@/domain/calendar/hijri';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';

export interface DateRangePickerProps {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  isCustomActive?: boolean;
  onApply: (startDate: string, endDate: string) => void;
  calendarSystem?: CalendarSystem;
  hijriOffset?: number;
  weekStartDay?: number;
  todayCivilDate: string;
  className?: string;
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

function getCalendarMonthBounds(
  system: CalendarSystem,
  year: number,
  month: number,
  hijriOffset: number
): { start: string; end: string } {
  if (system === 'persian') {
    const len = jalaliMonthLength(year, month);
    return {
      start: jalaliToCivil(year, month, 1),
      end: jalaliToCivil(year, month, len),
    };
  }
  if (system === 'hijri') {
    const len = hijriMonthLength(year, month, hijriOffset);
    return {
      start: hijriToCivil(year, month, 1, hijriOffset),
      end: hijriToCivil(year, month, len, hijriOffset),
    };
  }
  const len = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    start: toIsoCivilDate(year, month, 1),
    end: toIsoCivilDate(year, month, len),
  };
}

/**
 * Graphical multi-calendar Date Range Picker (Jalali / Gregorian / Hijri).
 * Built with Radix Popover — zero native <input type="date"> controls.
 */
export function DateRangePicker({
  startDate,
  endDate,
  isCustomActive = false,
  onApply,
  calendarSystem = 'persian',
  hijriOffset = 0,
  weekStartDay = 6,
  todayCivilDate,
  className,
}: DateRangePickerProps) {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [activeCal, setActiveCal] = useState<CalendarSystem>(calendarSystem);

  const [draftStart, setDraftStart] = useState<string>(startDate);
  const [draftEnd, setDraftEnd] = useState<string | null>(endDate);
  const [hoverDate, setHoverDate] = useState<string | null>(null);
  // 'start' = next click starts a fresh range; 'end' = next click closes the range
  const [pickingPhase, setPickingPhase] = useState<'start' | 'end'>('start');

  const initialYM = resolveViewYearMonth(endDate || todayCivilDate, activeCal, hijriOffset);
  const [viewYear, setViewYear] = useState(initialYM.year);
  const [viewMonth, setViewMonth] = useState(initialYM.month);

  useEffect(() => {
    setActiveCal(calendarSystem);
  }, [calendarSystem]);

  useEffect(() => {
    if (open) {
      setDraftStart(startDate);
      setDraftEnd(endDate);
      setHoverDate(null);
      setPickingPhase('start');
      const ym = resolveViewYearMonth(endDate || todayCivilDate, activeCal, hijriOffset);
      setViewYear(ym.year);
      setViewMonth(ym.month);
    }
  }, [open, startDate, endDate, todayCivilDate, activeCal, hijriOffset]);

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

  const handleDayClick = (civilDate: string) => {
    if (civilDate > todayCivilDate) return;

    if (pickingPhase === 'start') {
      setDraftStart(civilDate);
      setDraftEnd(null);
      setPickingPhase('end');
    } else {
      if (civilDate < draftStart) {
        setDraftEnd(draftStart);
        setDraftStart(civilDate);
      } else {
        setDraftEnd(civilDate);
      }
      setPickingPhase('start');
      setHoverDate(null);
    }
  };

  const handleApply = () => {
    const finalStart = draftStart || todayCivilDate;
    const finalEnd = draftEnd || finalStart;
    const [orderedStart, orderedEnd] =
      finalStart <= finalEnd ? [finalStart, finalEnd] : [finalEnd, finalStart];
    onApply(orderedStart, orderedEnd);
    setOpen(false);
  };

  const applyQuickRange = (s: string, e: string) => {
    const clampedEnd = e > todayCivilDate ? todayCivilDate : e;
    const clampedStart = s > clampedEnd ? clampedEnd : s;
    setDraftStart(clampedStart);
    setDraftEnd(clampedEnd);
    setPickingPhase('start');
    onApply(clampedStart, clampedEnd);
    setOpen(false);
  };

  const handleQuickThisWeek = () => {
    const dow = getDayOfWeek(todayCivilDate);
    const offset = (dow - weekStartDay + 7) % 7;
    applyQuickRange(addCivilDays(todayCivilDate, -offset), todayCivilDate);
  };

  const handleQuickThisMonth = () => {
    const ym = resolveViewYearMonth(todayCivilDate, activeCal, hijriOffset);
    const bounds = getCalendarMonthBounds(activeCal, ym.year, ym.month, hijriOffset);
    applyQuickRange(bounds.start, todayCivilDate);
  };

  const handleQuickLastMonth = () => {
    const ym = resolveViewYearMonth(todayCivilDate, activeCal, hijriOffset);
    const prevYear = ym.month === 1 ? ym.year - 1 : ym.year;
    const prevMonth = ym.month === 1 ? 12 : ym.month - 1;
    const bounds = getCalendarMonthBounds(activeCal, prevYear, prevMonth, hijriOffset);
    applyQuickRange(bounds.start, bounds.end);
  };

  // Visual preview bounds (includes live hover while picking the second date)
  const previewEndRaw = draftEnd ?? (pickingPhase === 'end' && hoverDate ? hoverDate : draftStart);
  const [previewStart, previewEnd] =
    draftStart <= previewEndRaw ? [draftStart, previewEndRaw] : [previewEndRaw, draftStart];

  const draftSpanDays = Math.max(1, diffCivilDays(previewEnd, previewStart) + 1);
  const activeSpanDays = Math.max(1, diffCivilDays(endDate, startDate) + 1);

  const formattedTriggerStart = formatDateBySystem(
    startDate,
    activeCal,
    locale,
    hijriOffset,
    'short'
  );
  const formattedTriggerEnd = formatDateBySystem(endDate, activeCal, locale, hijriOffset, 'short');

  const formattedDraftStart = draftStart
    ? formatDateBySystem(draftStart, activeCal, locale, hijriOffset, 'medium')
    : '—';
  const formattedDraftEnd = draftEnd
    ? formatDateBySystem(draftEnd, activeCal, locale, hijriOffset, 'medium')
    : pickingPhase === 'end' && hoverDate
    ? formatDateBySystem(hoverDate, activeCal, locale, hijriOffset, 'medium')
    : '—';

  return (
    <RadixPopover.Root open={open} onOpenChange={setOpen}>
      <RadixPopover.Trigger asChild>
        <button
          type="button"
          data-testid="analytics-range-custom"
          className={cn(
            'inline-flex items-center gap-2 h-9 px-3 rounded-xl border text-xs font-bold transition-all shadow-xs',
            isCustomActive
              ? 'bg-accent text-white border-accent shadow-sm'
              : 'bg-surface border-border-subtle text-text-main hover:border-accent/60 hover:bg-elevated/60',
            className
          )}
        >
          <CalendarRange
            className={cn('w-3.5 h-3.5 shrink-0', isCustomActive ? 'text-white' : 'text-accent')}
          />
          <span className="truncate">
            {isCustomActive
              ? `${formattedTriggerStart} – ${formattedTriggerEnd}`
              : t.analytics.rangeCustom}
          </span>
          <span
            className={cn(
              'hidden sm:inline-flex px-1.5 py-0.5 rounded-md text-[10px] font-mono tabular-nums shrink-0',
              isCustomActive ? 'bg-white/20 text-white' : 'bg-elevated text-text-muted'
            )}
          >
            {t.analytics.daysCount.replace('{n}', formatDigits(activeSpanDays, locale))}
          </span>
        </button>
      </RadixPopover.Trigger>

      <RadixPopover.Portal>
        <RadixPopover.Content
          data-testid="analytics-date-range-popover"
          sideOffset={8}
          collisionPadding={12}
          align="end"
          className="dm-popover-content z-[105] w-[min(340px,calc(100vw-1.5rem))] rounded-2xl border border-border-strong bg-overlay backdrop-blur-md p-4 text-xs text-text-main shadow-popover space-y-3.5"
        >
          {/* Selected Start / End Readout */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setPickingPhase('start')}
              className={cn(
                'rounded-xl border px-2.5 py-2 text-start transition-colors',
                pickingPhase === 'start'
                  ? 'border-accent bg-accent-soft/60'
                  : 'border-border-subtle bg-canvas hover:border-border-strong'
              )}
            >
              <div className="text-[10px] font-semibold text-text-muted">
                {t.analytics.fromDate}
              </div>
              <div className="text-[11px] font-bold text-text-main truncate mt-0.5 font-mono">
                {formattedDraftStart}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setPickingPhase('end')}
              className={cn(
                'rounded-xl border px-2.5 py-2 text-start transition-colors',
                pickingPhase === 'end'
                  ? 'border-accent bg-accent-soft/60'
                  : 'border-border-subtle bg-canvas hover:border-border-strong'
              )}
            >
              <div className="text-[10px] font-semibold text-text-muted">{t.analytics.toDate}</div>
              <div className="text-[11px] font-bold text-text-main truncate mt-0.5 font-mono">
                {formattedDraftEnd}
              </div>
            </button>
          </div>

          {/* Quick Calendar Shortcuts */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="range-quick-this-week"
              onClick={handleQuickThisWeek}
              className="px-2.5 py-1 rounded-lg bg-canvas hover:bg-accent-soft hover:text-accent border border-border-subtle text-[11px] font-semibold transition-colors"
            >
              {t.analytics.quickThisWeek}
            </button>
            <button
              type="button"
              data-testid="range-quick-this-month"
              onClick={handleQuickThisMonth}
              className="px-2.5 py-1 rounded-lg bg-canvas hover:bg-accent-soft hover:text-accent border border-border-subtle text-[11px] font-semibold transition-colors"
            >
              {t.analytics.quickThisMonth}
            </button>
            <button
              type="button"
              data-testid="range-quick-last-month"
              onClick={handleQuickLastMonth}
              className="px-2.5 py-1 rounded-lg bg-canvas hover:bg-accent-soft hover:text-accent border border-border-subtle text-[11px] font-semibold transition-colors"
            >
              {t.analytics.quickLastMonth}
            </button>
          </div>

          {/* Year & Month Navigation */}
          <div className="flex items-center justify-between gap-1 pt-1 border-t border-border-subtle">
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setViewYear((y) => y - 1)}
                className="p-1.5 rounded-lg hover:bg-elevated text-text-muted hover:text-text-main transition-colors"
                aria-label="Previous year"
              >
                <ChevronsLeft className="w-3.5 h-3.5 rtl:rotate-180" />
              </button>
              <button
                type="button"
                onClick={handlePrevMonth}
                className="p-1.5 rounded-lg hover:bg-elevated text-text-muted hover:text-text-main transition-colors"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
              </button>
            </div>

            <div className="font-display font-bold text-sm text-text-main tabular-nums">
              {monthNames[viewMonth - 1]} {formatDigits(viewYear, locale)}
            </div>

            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={handleNextMonth}
                className="p-1.5 rounded-lg hover:bg-elevated text-text-muted hover:text-text-main transition-colors"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4 rtl:rotate-180" />
              </button>
              <button
                type="button"
                onClick={() => setViewYear((y) => y + 1)}
                className="p-1.5 rounded-lg hover:bg-elevated text-text-muted hover:text-text-main transition-colors"
                aria-label="Next year"
              >
                <ChevronsRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {grid.weekdayHeaders.map((wd, idx) => (
              <div key={idx} className="text-[10px] font-bold text-text-muted py-0.5 uppercase">
                {wd}
              </div>
            ))}
          </div>

          {/* Calendar Day Cells */}
          <div className="grid grid-cols-7 gap-1 text-center font-mono tabular-nums">
            {Array.from({ length: grid.leadingEmptyCells }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-8" />
            ))}
            {grid.cells.map((cell) => {
              const isFuture = cell.civilDate > todayCivilDate;
              const isStart = cell.civilDate === previewStart;
              const isEnd = cell.civilDate === previewEnd;
              const isInRange =
                !isFuture && cell.civilDate > previewStart && cell.civilDate < previewEnd;
              const isToday = cell.civilDate === todayCivilDate;

              return (
                <button
                  key={cell.civilDate}
                  type="button"
                  disabled={isFuture}
                  data-date={cell.civilDate}
                  onMouseEnter={() => {
                    if (pickingPhase === 'end' && !isFuture) {
                      setHoverDate(cell.civilDate);
                    }
                  }}
                  onClick={() => handleDayClick(cell.civilDate)}
                  className={cn(
                    'h-8 rounded-lg text-xs transition-all flex items-center justify-center',
                    isFuture
                      ? 'text-text-muted/35 cursor-not-allowed'
                      : isStart || isEnd
                      ? 'bg-accent text-white font-bold shadow-xs'
                      : isInRange
                      ? 'bg-accent-soft text-accent font-semibold'
                      : isToday
                      ? 'ring-1 ring-accent/50 text-accent font-bold hover:bg-elevated'
                      : 'text-text-main hover:bg-elevated'
                  )}
                >
                  {formatDigits(cell.day, locale)}
                </button>
              );
            })}
          </div>

          {/* Helper Hint + Day Count */}
          <div className="flex items-center justify-between gap-2 text-[10px] text-text-muted">
            <span className="inline-flex items-center gap-1 truncate">
              <CalendarIcon className="w-3 h-3 text-accent shrink-0" />
              <span className="truncate">
                {pickingPhase === 'end' ? t.analytics.pickEndHint : t.analytics.pickStartHint}
              </span>
            </span>
            <span className="font-mono font-bold text-text-main tabular-nums shrink-0">
              {t.analytics.daysCount.replace('{n}', formatDigits(draftSpanDays, locale))}
            </span>
          </div>

          {/* Footer: Triple Calendar Switcher + Apply */}
          <div className="pt-2.5 border-t border-border-subtle flex items-center justify-between gap-2">
            <div className="flex items-center gap-0.5 bg-elevated p-0.5 rounded-lg border border-border-subtle">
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
                    'px-2 py-1 rounded-md text-[10px] font-semibold transition-colors',
                    activeCal === cal.id
                      ? 'bg-accent text-white shadow-xs'
                      : 'text-text-muted hover:text-text-main'
                  )}
                >
                  {cal.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              data-testid="analytics-date-range-apply"
              onClick={handleApply}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold shadow-xs transition-colors"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{t.analytics.applyRange}</span>
            </button>
          </div>
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );
}
