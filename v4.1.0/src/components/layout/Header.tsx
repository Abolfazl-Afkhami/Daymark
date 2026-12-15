import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  Clock,
  Maximize2,
  Minimize2,
  Monitor,
  Moon,
  Search,
  Settings,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useApp } from '@/application/stores/AppContext';
import { useFocusTimer } from '@/application/stores/FocusTimerContext';
import { formatDateBySystem, formatDigits } from '@/domain/calendar/format-date';
import type { CalendarSystem } from '@/domain/calendar/format-date';
import { formatClockText } from '@/domain/sessions/timer-engine';
import {
  getFullscreenState,
  isMobileRuntime,
  toggleFullscreen,
} from '@/infrastructure/platform/tauri-bridge';
import { useI18n } from '@/i18n';
import type { ThemeMode } from '@/lib/theme';
import { Select } from '@/components/ui/Select';
import { Tooltip } from '@/components/ui/Tooltip';

export function Header() {
  const { preferences, logicalToday, currentView, navigate, switchTheme } = useApp();
  const { isRunning, elapsedSeconds, displaySeconds } = useFocusTimer();
  const { t, locale } = useI18n();

  const [isFullscreen, setIsFullscreen] = useState(false);
  const mobile = useMemo(() => isMobileRuntime(), []);

  useEffect(() => {
    if (mobile) return;
    void getFullscreenState().then(setIsFullscreen);

    const onCustomFs = (e: Event) => {
      const detail = (e as CustomEvent<boolean>).detail;
      if (typeof detail === 'boolean') setIsFullscreen(detail);
    };
    const onNativeFs = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    window.addEventListener('daymark:fullscreen-change', onCustomFs);
    document.addEventListener('fullscreenchange', onNativeFs);
    return () => {
      window.removeEventListener('daymark:fullscreen-change', onCustomFs);
      document.removeEventListener('fullscreenchange', onNativeFs);
    };
  }, [mobile]);

  const handleToggleFullscreen = () => {
    void toggleFullscreen().then((next) => {
      setIsFullscreen(next);
      window.dispatchEvent(new CustomEvent('daymark:fullscreen-change', { detail: next }));
    });
  };

  const calSystem = preferences.calendarSystem as CalendarSystem;
  const primaryDate = formatDateBySystem(
    logicalToday,
    calSystem,
    locale,
    preferences.hijriOffset,
    'full'
  );
  const secondaryCalendar: CalendarSystem = calSystem === 'persian' ? 'gregorian' : 'persian';
  const secondaryDate = formatDateBySystem(
    logicalToday,
    secondaryCalendar,
    locale,
    preferences.hijriOffset,
    'short'
  );

  const shortcutLabel = useMemo(() => {
    if (typeof navigator !== 'undefined' && /Mac|iPod|iPhone|iPad/i.test(navigator.platform)) {
      return '⌘K';
    }
    return 'Ctrl+K';
  }, []);

  const themeOptions = useMemo(
    () => [
      { value: 'system', label: t.theme.system, icon: <Monitor className="w-3.5 h-3.5" /> },
      { value: 'light', label: t.theme.light, icon: <Sun className="w-3.5 h-3.5 text-amber-500" /> },
      { value: 'dark', label: t.theme.dark, icon: <Moon className="w-3.5 h-3.5 text-blue-400" /> },
      { value: 'sepia', label: t.theme.sepia, icon: <BookOpen className="w-3.5 h-3.5 text-amber-700" /> },
      { value: 'oled', label: t.theme.oled, icon: <Sparkles className="w-3.5 h-3.5 text-indigo-400" /> },
    ],
    [t.theme]
  );

  const openCommandPalette = () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }));
  };

  // Floating mini-timer readout when active outside Focus View
  const showMiniTimer = currentView !== 'focus' && (isRunning || elapsedSeconds > 0);
  const miniClock = formatClockText(displaySeconds);

  return (
    <header
      data-tour="header"
      className="min-h-14 pt-[env(safe-area-inset-top)] border-b border-border-subtle bg-surface/95 backdrop-blur-md px-4 sm:px-6 lg:px-8 xl:px-10 2xl:px-12 flex items-center justify-between shrink-0 gap-2 sm:gap-3 z-20"
    >
      {/* Triple Calendar Date Badge */}
      <div className="flex items-center gap-2 min-w-0">
        <div className="flex items-center gap-2 bg-elevated/80 border border-border-subtle px-2.5 sm:px-3 py-1.5 rounded-xl text-xs min-w-0">
          <CalendarDays className="w-3.5 h-3.5 text-accent shrink-0" />
          <span className="font-semibold text-text-main truncate">{primaryDate}</span>
          <span className="hidden sm:inline text-text-muted text-[11px] font-mono tabular-nums shrink-0">
            ({secondaryDate})
          </span>
        </div>

        {showMiniTimer && (
          <button
            type="button"
            onClick={() => navigate('focus')}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-accent-soft border border-accent/30 text-accent text-xs font-mono font-bold tabular-nums hover:bg-accent/20 transition-colors shrink-0"
            title={t.focus.returnToFocusRoom}
          >
            <Clock className={`w-3.5 h-3.5 ${isRunning ? 'animate-pulse' : ''}`} />
            <span dir="ltr">{formatDigits(miniClock, locale)}</span>
          </button>
        )}
      </div>

      {/* Right Controls: Theme Select, Fullscreen (F11), Command Palette, Settings */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <div className="hidden sm:block w-36">
          <Select
            size="sm"
            value={preferences.theme}
            onValueChange={(val) => void switchTheme(val as ThemeMode)}
            options={themeOptions}
            ariaLabel={t.theme.quickToggle}
            triggerClassName="bg-elevated/70 h-8"
          />
        </div>

        {!mobile && (
          <Tooltip content={isFullscreen ? t.theme.exitFullscreen : t.theme.enterFullscreen}>
            <button
              type="button"
              onClick={handleToggleFullscreen}
              data-testid="header-fullscreen-btn"
              className="hidden sm:flex h-8 w-8 items-center justify-center rounded-xl hover:bg-elevated text-text-muted hover:text-text-main transition-colors border border-transparent hover:border-border-subtle"
              aria-label={isFullscreen ? t.theme.exitFullscreen : t.theme.enterFullscreen}
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
          </Tooltip>
        )}

        <Tooltip content={t.theme.commandPalette}>
          <button
            type="button"
            onClick={openCommandPalette}
            className="flex items-center gap-1.5 h-8 px-2.5 rounded-xl bg-elevated/70 hover:bg-accent-soft border border-border-subtle text-xs text-text-muted hover:text-accent transition-colors"
            aria-label={t.theme.commandPalette}
          >
            {mobile ? (
              <Search className="w-3.5 h-3.5" />
            ) : (
              <kbd className="font-mono text-[11px] font-bold">{shortcutLabel}</kbd>
            )}
          </button>
        </Tooltip>

        <Tooltip content={t.nav.settings}>
          <button
            type="button"
            onClick={() => navigate('settings')}
            className="h-8 w-8 flex items-center justify-center rounded-xl hover:bg-elevated text-text-muted hover:text-text-main transition-colors border border-transparent hover:border-border-subtle"
            aria-label={t.nav.settings}
          >
            <Settings className="w-4 h-4" />
          </button>
        </Tooltip>
      </div>
    </header>
  );
}
