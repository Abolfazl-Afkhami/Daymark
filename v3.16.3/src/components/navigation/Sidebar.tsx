// src/components/navigation/Sidebar.tsx
import React from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Target,
  BarChart3,
  Settings,
  BookOpen,
  FolderKanban,
} from 'lucide-react';
import { useI18n } from '@/lib/i18n';

interface SidebarProps {
  currentView: string;
  onNavigate: (view: string) => void;
}

export function Sidebar({ currentView, onNavigate }: SidebarProps) {
  const { t } = useI18n();

  const navItems = [
    { id: 'today', label: t.nav.today, icon: Calendar },
    { id: 'focus', label: t.nav.focus, icon: Clock },
    { id: 'vault', label: t.nav.vault, icon: BookOpen },
    { id: 'habits', label: t.nav.habits, icon: CheckCircle2 },
    { id: 'goals', label: t.nav.goals, icon: Target },
    { id: 'projects', label: t.nav.projects, icon: FolderKanban },
    { id: 'analytics', label: t.nav.analytics, icon: BarChart3 },
  ];

  return (
    <aside className="hidden md:flex flex-col w-64 border-e border-border-subtle bg-surface p-4 shrink-0 justify-between select-none">
      <div>
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-2 py-3 border-b border-border-subtle mb-4">
          <div className="w-9 h-9 rounded-xl bg-accent flex items-center justify-center text-white font-extrabold text-lg shadow-sm shrink-0">
            D
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="font-extrabold text-base tracking-tight leading-tight text-text-main">
                Daymark
              </h1>
            </div>
            <p className="text-[11px] text-text-muted truncate">{t.nav.brandSubtitle}</p>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-accent/15 text-accent font-bold shadow-xs'
                    : 'text-text-muted hover:text-text-main hover:bg-elevated/70'
                }`}
              >
                <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'stroke-[2.2]' : 'stroke-[1.8]'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Settings Footer */}
      <div className="pt-3 border-t border-border-subtle">
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
            currentView === 'settings'
              ? 'bg-accent/15 text-accent font-bold shadow-xs'
              : 'text-text-muted hover:text-text-main hover:bg-elevated/70'
          }`}
        >
          <Settings
            className={`w-5 h-5 shrink-0 ${
              currentView === 'settings' ? 'stroke-[2.2]' : 'stroke-[1.8]'
            }`}
          />
          <span className="truncate">{t.nav.settings}</span>
        </button>
      </div>
    </aside>
  );
}
