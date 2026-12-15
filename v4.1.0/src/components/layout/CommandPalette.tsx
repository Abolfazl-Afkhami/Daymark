import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Book,
  BookOpen,
  Calendar,
  CheckSquare,
  Compass,
  FolderKanban,
  Globe,
  Keyboard,
  Maximize2,
  Moon,
  Search,
  Settings,
  Sparkles,
  Sun,
  Target,
  Terminal,
  Timer,
} from 'lucide-react';
import { useApp } from '@/application/stores/AppContext';
import { useFocusTimer } from '@/application/stores/FocusTimerContext';
import { useToast } from '@/application/stores/ToastContext';
import { parseCLICommand } from '@/domain/cli/command-parser';
import { vaultService } from '@/application/services/vault-service';
import { LANGUAGE_OPTIONS, useI18n } from '@/i18n';
import { isMobileRuntime, toggleFullscreen } from '@/infrastructure/platform/tauri-bridge';
import type { ThemeMode } from '@/lib/theme';

interface CommandItem {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  action: () => void | Promise<void>;
}

export function CommandPalette() {
  const { navigate, switchTheme, switchLanguage, startTour, logicalToday, preferences, bumpDataRevision } =
    useApp();
  const { startQuickTimer } = useFocusTimer();
  const { t } = useI18n();
  const toast = useToast();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const parsedCli = useMemo(() => parseCLICommand(query), [query]);

  const commands = useMemo<CommandItem[]>(() => {
    const closeAnd = (fn: () => void | Promise<void>) => async () => {
      setOpen(false);
      await fn();
    };

    const items: CommandItem[] = [];

    // Live CLI quick action if query matches a structured command
    if (parsedCli.type !== 'SEARCH') {
      items.push({
        id: 'cli-run',
        title: `CLI: ${query.trim()}`,
        subtitle: t.command.cliHint,
        icon: <Terminal className="w-4 h-4 text-emerald-500" />,
        action: closeAnd(async () => {
          try {
            if (parsedCli.type === 'FOCUS') {
              startQuickTimer(parsedCli.durationMinutes, parsedCli.tag);
              navigate('focus');
            } else if (parsedCli.type === 'REVIEW_ADD') {
              await vaultService.createReview({
                title: parsedCli.title,
                todayCivilDate: logicalToday,
                areaId: 'cat_academic',
              });
              bumpDataRevision();
              navigate('vault', { vaultTab: 'reviews' });
            } else if (parsedCli.type === 'TIL_ADD') {
              await vaultService.createNote({
                title: parsedCli.title,
                content: parsedCli.title,
                language: 'markdown',
                tags: parsedCli.tag ? [parsedCli.tag] : [],
                areaId: 'cat_academic',
                civilDate: logicalToday,
              });
              bumpDataRevision();
              navigate('vault', { vaultTab: 'vault' });
            } else if (parsedCli.type === 'TEST_LOG') {
              await vaultService.createPracticeLog({
                areaId: 'cat_academic',
                topic: parsedCli.topic,
                totalQuestions: parsedCli.total,
                correctCount: parsedCli.correct,
                wrongCount: parsedCli.wrong,
                durationMinutes: Math.max(10, Math.round(parsedCli.total * 1.5)),
                civilDate: logicalToday,
                timeZone: preferences.timeZone,
              });
              bumpDataRevision();
              navigate('vault', { vaultTab: 'practice' });
            }
            toast.success(t.command.cliExecuted.replace('{cmd}', query.trim()));
          } catch (err) {
            toast.error(err);
          }
        }),
      });
    }

    const themeRun = (mode: ThemeMode) => closeAnd(() => switchTheme(mode));

    items.push(
      {
        id: 'nav-today',
        title: t.command.navTodayTitle,
        subtitle: t.command.navTodaySub,
        icon: <Calendar className="w-4 h-4 text-accent" />,
        action: closeAnd(() => navigate('today')),
      },
      {
        id: 'nav-focus',
        title: t.command.navFocusTitle,
        subtitle: t.command.navFocusSub,
        icon: <Timer className="w-4 h-4 text-emerald-500" />,
        action: closeAnd(() => navigate('focus')),
      },
      {
        id: 'nav-vault',
        title: t.command.navVaultTitle,
        subtitle: t.command.navVaultSub,
        icon: <BookOpen className="w-4 h-4 text-blue-500" />,
        action: closeAnd(() => navigate('vault')),
      },
      {
        id: 'nav-habits',
        title: t.command.navHabitsTitle,
        subtitle: t.command.navHabitsSub,
        icon: <CheckSquare className="w-4 h-4 text-purple-500" />,
        action: closeAnd(() => navigate('habits')),
      },
      {
        id: 'nav-goals',
        title: t.command.navGoalsTitle,
        subtitle: t.command.navGoalsSub,
        icon: <Target className="w-4 h-4 text-rose-500" />,
        action: closeAnd(() => navigate('goals')),
      },
      {
        id: 'nav-projects',
        title: t.command.navProjectsTitle,
        subtitle: t.command.navProjectsSub,
        icon: <FolderKanban className="w-4 h-4 text-amber-500" />,
        action: closeAnd(() => navigate('projects')),
      },
      {
        id: 'nav-analytics',
        title: t.command.navAnalyticsTitle,
        subtitle: t.command.navAnalyticsSub,
        icon: <BarChart3 className="w-4 h-4 text-cyan-500" />,
        action: closeAnd(() => navigate('analytics')),
      },
      {
        id: 'nav-settings',
        title: t.command.navSettingsTitle,
        subtitle: t.command.navSettingsSub,
        icon: <Settings className="w-4 h-4 text-text-muted" />,
        action: closeAnd(() => navigate('settings')),
      },
      {
        id: 'replay-tour',
        title: t.command.replayTourTitle,
        subtitle: t.command.replayTourSub,
        icon: <Compass className="w-4 h-4 text-accent" />,
        action: closeAnd(() => startTour()),
      },
      ...(!isMobileRuntime()
        ? [
            {
              id: 'toggle-fullscreen',
              title: t.command.toggleFullscreenTitle,
              subtitle: t.command.toggleFullscreenSub,
              icon: <Maximize2 className="w-4 h-4 text-accent" />,
              action: closeAnd(async () => {
                const isFs = await toggleFullscreen();
                window.dispatchEvent(new CustomEvent('daymark:fullscreen-change', { detail: isFs }));
              }),
            },
          ]
        : []),
      {
        id: 'theme-light',
        title: t.command.themeLightTitle,
        subtitle: t.command.themeLightSub,
        icon: <Sun className="w-4 h-4 text-amber-500" />,
        action: themeRun('light'),
      },
      {
        id: 'theme-dark',
        title: t.command.themeDarkTitle,
        subtitle: t.command.themeDarkSub,
        icon: <Moon className="w-4 h-4 text-blue-400" />,
        action: themeRun('dark'),
      },
      {
        id: 'theme-sepia',
        title: t.command.themeSepiaTitle,
        subtitle: t.command.themeSepiaSub,
        icon: <Book className="w-4 h-4 text-amber-700" />,
        action: themeRun('sepia'),
      },
      {
        id: 'theme-oled',
        title: t.command.themeOledTitle,
        subtitle: t.command.themeOledSub,
        icon: <Sparkles className="w-4 h-4 text-indigo-400" />,
        action: themeRun('oled'),
      },
      ...LANGUAGE_OPTIONS.map((lang) => ({
        id: `lang-${lang.code}`,
        title: lang.nativeLabel,
        subtitle: `${t.settings.languageLabel} (${lang.dir.toUpperCase()})`,
        icon: <Globe className="w-4 h-4 text-accent" />,
        action: closeAnd(() => switchLanguage(lang.code)),
      }))
    );

    return items;
  }, [
    parsedCli,
    query,
    t,
    navigate,
    switchTheme,
    switchLanguage,
    startTour,
    startQuickTimer,
    logicalToday,
    preferences.timeZone,
    bumpDataRevision,
    toast,
  ]);

  const filtered = useMemo(() => {
    if (!query.trim()) return commands;
    const q = query.trim().toLowerCase();
    return commands.filter(
      (cmd) =>
        cmd.id === 'cli-run' ||
        cmd.title.toLowerCase().includes(q) ||
        cmd.subtitle.toLowerCase().includes(q)
    );
  }, [commands, query]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const activeEl = itemRefs.current[selectedIndex];
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex, open]);

  if (!open) return null;

  const handleKeyDownList = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, filtered.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + Math.max(1, filtered.length)) % Math.max(1, filtered.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filtered[selectedIndex];
      if (target) void target.action();
    }
  };

  return (
    <div
      data-testid="command-palette-backdrop"
      className="fixed inset-0 z-[95] flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm"
      onClick={() => setOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.theme.commandPalette}
        data-testid="command-palette-dialog"
        className="w-full max-w-2xl bg-surface border border-border-strong rounded-2xl shadow-modal overflow-hidden flex flex-col max-h-[min(68vh,560px)]"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDownList}
      >
        <div className="flex items-center px-4 py-3.5 border-b border-border-subtle gap-3 bg-canvas/50">
          <Search className="w-4 h-4 text-accent shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.command.placeholder}
            className="flex-1 bg-transparent border-none text-sm text-text-main placeholder:text-text-muted focus:outline-none"
          />
          <kbd className="hidden sm:inline-block text-[10px] bg-elevated border border-border-subtle px-1.5 py-0.5 rounded-md text-text-muted font-mono">
            ESC
          </kbd>
        </div>

        <div className="overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="text-center py-8 text-text-muted text-xs">
              {t.command.noResults.replace('{query}', query)}
            </div>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => void item.action()}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl text-start transition-colors ${
                    active
                      ? 'bg-accent-soft text-accent font-semibold'
                      : 'text-text-main hover:bg-elevated/70'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`p-2 rounded-lg shrink-0 ${active ? 'bg-accent/15' : 'bg-elevated'}`}>
                      {item.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs truncate">{item.title}</div>
                      <div className="text-[11px] text-text-muted truncate">{item.subtitle}</div>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="border-t border-border-subtle px-4 py-2.5 bg-canvas/50 flex flex-wrap items-center justify-between gap-2 text-[11px] text-text-muted">
          <div className="flex items-center gap-2">
            <Keyboard className="w-3.5 h-3.5 text-accent" />
            <span>{t.command.footerHint}</span>
          </div>
          <span className="font-mono text-[10px] opacity-80">{t.command.cliHint}</span>
        </div>
      </div>
    </div>
  );
}
