// src/components/ui/CommandPalette.tsx
import React, { useState, useEffect, useRef } from 'react';
import { applyThemeImmediately, ThemeMode } from '@/lib/theme';
import { updateThemeAction } from '@/application/actions/settings-actions';
import { useI18n } from '@/lib/i18n';
import {
  Search,
  Calendar,
  CheckSquare,
  Timer,
  BookOpen,
  Target,
  FolderKanban,
  BarChart3,
  Settings,
  Sun,
  Moon,
  Book,
  Sparkles,
  Keyboard,
} from 'lucide-react';

interface CommandItem {
  id: string;
  title: string;
  subtitle: string;
  category: 'NAVIGATION' | 'THEME';
  icon: React.ReactNode;
  action: () => void;
}

interface Props {
  onNavigate?: (view: string) => void;
}

export function CommandPalette({ onNavigate }: Props) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleThemeSwitch = (mode: ThemeMode) => {
    applyThemeImmediately(mode);
    updateThemeAction(mode).catch(() => {});
    setOpen(false);
  };

  const navigateTo = (view: string) => {
    onNavigate?.(view);
    setOpen(false);
  };

  const commands: CommandItem[] = [
    {
      id: 'nav-today',
      title: t('command.navTodayTitle'),
      subtitle: t('command.navTodaySub'),
      category: 'NAVIGATION',
      icon: <Calendar className="w-4 h-4 text-accent" />,
      action: () => navigateTo('today'),
    },
    {
      id: 'nav-focus',
      title: t('command.navFocusTitle'),
      subtitle: t('command.navFocusSub'),
      category: 'NAVIGATION',
      icon: <Timer className="w-4 h-4 text-emerald-500" />,
      action: () => navigateTo('focus'),
    },
    {
      id: 'nav-vault',
      title: t('command.navVaultTitle'),
      subtitle: t('command.navVaultSub'),
      category: 'NAVIGATION',
      icon: <BookOpen className="w-4 h-4 text-blue-500" />,
      action: () => navigateTo('vault'),
    },
    {
      id: 'nav-habits',
      title: t('command.navHabitsTitle'),
      subtitle: t('command.navHabitsSub'),
      category: 'NAVIGATION',
      icon: <CheckSquare className="w-4 h-4 text-purple-500" />,
      action: () => navigateTo('habits'),
    },
    {
      id: 'nav-goals',
      title: t('command.navGoalsTitle'),
      subtitle: t('command.navGoalsSub'),
      category: 'NAVIGATION',
      icon: <Target className="w-4 h-4 text-rose-500" />,
      action: () => navigateTo('goals'),
    },
    {
      id: 'nav-projects',
      title: t('command.navProjectsTitle'),
      subtitle: t('command.navProjectsSub'),
      category: 'NAVIGATION',
      icon: <FolderKanban className="w-4 h-4 text-amber-500" />,
      action: () => navigateTo('projects'),
    },
    {
      id: 'nav-analytics',
      title: t('command.navAnalyticsTitle'),
      subtitle: t('command.navAnalyticsSub'),
      category: 'NAVIGATION',
      icon: <BarChart3 className="w-4 h-4 text-cyan-500" />,
      action: () => navigateTo('analytics'),
    },
    {
      id: 'nav-settings',
      title: t('command.navSettingsTitle'),
      subtitle: t('command.navSettingsSub'),
      category: 'NAVIGATION',
      icon: <Settings className="w-4 h-4 text-text-muted" />,
      action: () => navigateTo('settings'),
    },
    {
      id: 'theme-light',
      title: t('command.themeLightTitle'),
      subtitle: t('command.themeLightSub'),
      category: 'THEME',
      icon: <Sun className="w-4 h-4 text-amber-500" />,
      action: () => handleThemeSwitch('light'),
    },
    {
      id: 'theme-dark',
      title: t('command.themeDarkTitle'),
      subtitle: t('command.themeDarkSub'),
      category: 'THEME',
      icon: <Moon className="w-4 h-4 text-blue-400" />,
      action: () => handleThemeSwitch('dark'),
    },
    {
      id: 'theme-sepia',
      title: t('command.themeSepiaTitle'),
      subtitle: t('command.themeSepiaSub'),
      category: 'THEME',
      icon: <Book className="w-4 h-4 text-amber-700" />,
      action: () => handleThemeSwitch('sepia'),
    },
    {
      id: 'theme-oled',
      title: t('command.themeOledTitle'),
      subtitle: t('command.themeOledSub'),
      category: 'THEME',
      icon: <Sparkles className="w-4 h-4 text-indigo-400" />,
      action: () => handleThemeSwitch('oled'),
    },
  ];

  const filteredCommands = commands.filter((cmd) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return cmd.title.toLowerCase().includes(q) || cmd.subtitle.toLowerCase().includes(q);
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleKeyDownList = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % (filteredCommands.length || 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredCommands.length) % (filteredCommands.length || 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredCommands[selectedIndex]) {
        filteredCommands[selectedIndex].action();
      }
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-lg bg-surface border border-border-subtle rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[75vh]"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDownList}
      >
        <div className="flex items-center px-4 py-3 border-b border-border-subtle gap-3 bg-canvas/40">
          <Search className="w-5 h-5 text-text-muted shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('command.placeholder')}
            className="flex-1 bg-transparent border-none text-sm text-text-main placeholder-text-muted focus:outline-none"
          />
          <kbd className="hidden sm:inline-block text-[10px] bg-elevated border border-border-subtle px-1.5 py-0.5 rounded text-text-muted font-mono">
            ESC
          </kbd>
        </div>

        <div className="overflow-y-auto p-2 space-y-1">
          {filteredCommands.length === 0 ? (
            <div className="text-center py-8 text-text-muted text-xs">
              {t('command.noResults').replace('{query}', query)}
            </div>
          ) : (
            filteredCommands.map((item, index) => {
              const isSelected = index === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.action}
                  onMouseEnter={() => setSelectedIndex(index)}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl text-start transition-all ${
                    isSelected
                      ? 'bg-accent/15 text-accent font-semibold'
                      : 'text-text-main hover:bg-elevated/70'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`p-2 rounded-lg shrink-0 ${
                        isSelected ? 'bg-accent/20' : 'bg-elevated'
                      }`}
                    >
                      {item.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs truncate">{item.title}</div>
                      <div className="text-[11px] text-text-muted truncate">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="border-t border-border-subtle px-4 py-2 bg-canvas/40 flex items-center justify-between text-[11px] text-text-muted">
          <div className="flex items-center gap-2">
            <Keyboard className="w-3.5 h-3.5" />
            <span>{t('command.footerHint')}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
