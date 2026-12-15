import React, { useState } from 'react';
import * as RadixPopover from '@radix-ui/react-popover';
import {
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  FolderKanban,
  LayoutGrid,
  Settings,
  Target,
} from 'lucide-react';
import { useApp } from '@/application/stores/AppContext';
import type { AppView } from '@/application/stores/AppContext';
import { useFocusTimer } from '@/application/stores/FocusTimerContext';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';

export function BottomNav() {
  const { currentView, navigate } = useApp();
  const { isRunning, elapsedSeconds } = useFocusTimer();
  const { t } = useI18n();
  const [moreOpen, setMoreOpen] = useState(false);

  const primaryItems: Array<{
    id: AppView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'today', label: t.nav.today, icon: Calendar },
    { id: 'focus', label: t.nav.focus, icon: Clock },
    { id: 'habits', label: t.nav.habits, icon: CheckCircle2 },
    { id: 'vault', label: t.nav.vault, icon: BookOpen },
    { id: 'analytics', label: t.nav.analytics, icon: BarChart3 },
  ];

  const moreItems: Array<{
    id: AppView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'goals', label: t.nav.goals, icon: Target },
    { id: 'projects', label: t.nav.projects, icon: FolderKanban },
    { id: 'settings', label: t.nav.settings, icon: Settings },
  ];

  const isMoreActive = moreItems.some((m) => m.id === currentView);

  return (
    <nav
      data-tour="mobile-nav"
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 min-h-16 bg-overlay backdrop-blur-md border-t border-border-subtle flex items-center justify-around px-1 z-40 pb-[env(safe-area-inset-bottom)] shadow-popover"
    >
      {primaryItems.map((item) => {
        const Icon = item.icon;
        const isActive = currentView === item.id;
        const showLiveDot = item.id === 'focus' && (isRunning || elapsedSeconds > 0);
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => navigate(item.id)}
            className={cn(
              'relative flex flex-col items-center justify-center min-w-[48px] min-h-[48px] px-1.5 py-1 rounded-xl text-[10px] font-medium transition-all',
              isActive
                ? 'text-accent font-bold bg-accent-soft'
                : 'text-text-muted hover:text-text-main active:scale-95'
            )}
          >
            <div className="relative">
              <Icon
                className={cn(
                  'w-5 h-5 mb-0.5 shrink-0',
                  isActive ? 'stroke-[2.4]' : 'stroke-[1.8]'
                )}
              />
              {showLiveDot && (
                <span
                  className={cn(
                    'w-2 h-2 rounded-full absolute -top-0.5 -end-1 ring-2 ring-surface',
                    isRunning ? 'bg-status-complete animate-pulse' : 'bg-status-partial'
                  )}
                />
              )}
            </div>
            <span className="truncate max-w-[54px] text-center">{item.label}</span>
          </button>
        );
      })}

      {/* More Menu for Goals, Projects & Settings on Mobile / Android */}
      <RadixPopover.Root open={moreOpen} onOpenChange={setMoreOpen}>
        <RadixPopover.Trigger asChild>
          <button
            type="button"
            className={cn(
              'flex flex-col items-center justify-center min-w-[48px] min-h-[48px] px-1.5 py-1 rounded-xl text-[10px] font-medium transition-all',
              isMoreActive
                ? 'text-accent font-bold bg-accent-soft'
                : 'text-text-muted hover:text-text-main active:scale-95'
            )}
            aria-label={t.common.more}
          >
            <LayoutGrid
              className={cn(
                'w-5 h-5 mb-0.5 shrink-0',
                isMoreActive ? 'stroke-[2.4]' : 'stroke-[1.8]'
              )}
            />
            <span className="truncate max-w-[54px] text-center">{t.common.more}</span>
          </button>
        </RadixPopover.Trigger>
        <RadixPopover.Portal>
          <RadixPopover.Content
            side="top"
            align="end"
            sideOffset={10}
            collisionPadding={12}
            className="dm-popover-content z-[75] w-52 rounded-2xl border border-border-strong bg-overlay backdrop-blur-md p-1.5 shadow-popover space-y-1"
          >
            {moreItems.map((item) => {
              const Icon = item.icon;
              const active = currentView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    navigate(item.id);
                    setMoreOpen(false);
                  }}
                  className={cn(
                    'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs transition-colors',
                    active
                      ? 'bg-accent-soft text-accent font-bold'
                      : 'text-text-main hover:bg-elevated'
                  )}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </RadixPopover.Content>
        </RadixPopover.Portal>
      </RadixPopover.Root>
    </nav>
  );
}
