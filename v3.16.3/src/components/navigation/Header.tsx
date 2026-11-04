// src/components/navigation/Header.tsx
import React, { useState, useEffect } from 'react';
import { Settings, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatDateBySystem, CalendarSystem, AppLocale } from '@/lib/calendar/format-date';
import { QuickThemeToggle } from '@/components/ui/QuickThemeToggle';
import { useI18n } from '@/lib/i18n';

interface HeaderProps {
  currentDate?: string; // YYYY-MM-DD
  onNavigate?: (view: string) => void;
  calendarSystem?: CalendarSystem;
  hijriOffset?: number;
}

export function Header({
  currentDate = new Date().toISOString().slice(0, 10),
  onNavigate,
  calendarSystem = 'persian',
  hijriOffset = 0,
}: HeaderProps) {
  const { t, locale } = useI18n();

  const primaryDate = formatDateBySystem(
    currentDate,
    calendarSystem,
    locale as AppLocale,
    hijriOffset,
    'full'
  );

  const secondaryCalendar = calendarSystem === 'persian' ? 'gregorian' : 'persian';
  const secondaryDate = formatDateBySystem(
    currentDate,
    secondaryCalendar,
    locale as AppLocale,
    hijriOffset,
    'short'
  );

  return (
    <header className="h-14 border-b border-border-subtle bg-surface px-4 flex items-center justify-between shrink-0 gap-3">
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5 bg-elevated px-2.5 py-1 rounded-md text-xs font-medium">
          <span className="font-semibold text-text-main">{primaryDate}</span>
          <span className="text-text-muted text-[11px]">({secondaryDate})</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-xs font-medium px-2 py-1 bg-elevated rounded">{t.common.today}</span>

        <div className="ms-1 ps-2 border-s border-border-subtle flex items-center gap-2">
          <QuickThemeToggle />
        </div>

        {onNavigate && (
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="p-1.5 rounded-md hover:bg-elevated text-text-muted hover:text-text-main transition-colors"
            title={t.nav.settings}
            aria-label={t.nav.settings}
          >
            <Settings className="w-4 h-4" />
          </button>
        )}
      </div>
    </header>
  );
}
