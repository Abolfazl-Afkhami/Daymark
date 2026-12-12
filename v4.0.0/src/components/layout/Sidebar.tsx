import React from 'react';
import {
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  FolderKanban,
  Settings,
  Target,
} from 'lucide-react';
import { useApp } from '@/application/stores/AppContext';
import type { AppView } from '@/application/stores/AppContext';
import { useFocusTimer } from '@/application/stores/FocusTimerContext';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';

export function Sidebar() {
  const { currentView, navigate } = useApp();
  const { isRunning, elapsedSeconds } = useFocusTimer();
  const { t } = useI18n();

  const navItems: Array<{ id: AppView; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'today', label: t.nav.today, icon: Calendar },
    { id: 'focus', label: t.nav.focus, icon: Clock },
    { id: 'vault', label: t.nav.vault, icon: BookOpen },
    { id: 'habits', label: t.nav.habits, icon: CheckCircle2 },
    { id: 'goals', label: t.nav.goals, icon: Target },
    { id: 'projects', label: t.nav.projects, icon: FolderKanban },
    { id: 'analytics', label: t.nav.analytics, icon: BarChart3 },
  ];

  return (
    <aside
      data-tour="sidebar"
      className="hidden md:flex flex-col w-64 border-e border-border-subtle bg-surface/95 p-4 shrink-0 justify-between select-none"
    >
      <div>
        {/* Brand Emblem */}
        <div className="flex items-center gap-3 px-2 py-3 border-b border-border-subtle mb-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-blue-700 flex items-center justify-center text-white font-display font-extrabold text-lg shadow-md relative shrink-0">
            <span>D</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 absolute bottom-2 end-2 ring-2 ring-blue-700" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-display font-extrabold text-base tracking-tight leading-tight text-text-main">
                Daymark
              </h1>
              <span className="px-1.5 py-0.5 rounded-md bg-accent-soft text-accent font-mono text-[10px] font-bold">
                v4.0
              </span>
            </div>
            <p className="text-[11px] text-text-muted truncate mt-0.5">{t.nav.brandSubtitle}</p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Primary Navigation" className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            const showLiveDot = item.id === 'focus' && (isRunning || elapsedSeconds > 0);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={cn(
                  'w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-[13px] transition-all duration-150',
                  isActive
                    ? 'bg-accent-soft text-accent font-bold shadow-xs'
                    : 'text-text-muted font-medium hover:text-text-main hover:bg-elevated/80'
                )}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={cn(
                      'w-[18px] h-[18px] shrink-0',
                      isActive ? 'stroke-[2.3]' : 'stroke-[1.8]'
                    )}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {showLiveDot && (
                  <span
                    className={cn(
                      'w-2 h-2 rounded-full shrink-0',
                      isRunning ? 'bg-status-complete animate-pulse' : 'bg-status-partial'
                    )}
                  />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Settings Footer */}
      <div className="pt-3 border-t border-border-subtle">
        <button
          type="button"
          onClick={() => navigate('settings')}
          className={cn(
            'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] transition-all duration-150',
            currentView === 'settings'
              ? 'bg-accent-soft text-accent font-bold shadow-xs'
              : 'text-text-muted font-medium hover:text-text-main hover:bg-elevated/80'
          )}
        >
          <Settings
            className={cn(
              'w-[18px] h-[18px] shrink-0',
              currentView === 'settings' ? 'stroke-[2.3]' : 'stroke-[1.8]'
            )}
          />
          <span className="truncate">{t.nav.settings}</span>
        </button>
      </div>
    </aside>
  );
}
