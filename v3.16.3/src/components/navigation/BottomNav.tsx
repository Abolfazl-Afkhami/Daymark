// src/components/navigation/BottomNav.tsx
import React from 'react';
import { Calendar, CheckCircle2, Clock, Target, BarChart3, BookOpen } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

interface BottomNavProps {
  currentView: string;
  onNavigate: (view: string) => void;
}

export function BottomNav({ currentView, onNavigate }: BottomNavProps) {
  const { t } = useI18n();

  const mobileNavItems = [
    { id: 'today', label: t.nav.today, icon: Calendar },
    { id: 'focus', label: t.nav.focus, icon: Clock },
    { id: 'vault', label: t.nav.vault, icon: BookOpen },
    { id: 'habits', label: t.nav.habits, icon: CheckCircle2 },
    { id: 'goals', label: t.nav.goals, icon: Target },
    { id: 'analytics', label: t.nav.analytics, icon: BarChart3 },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 h-16 bg-surface/95 backdrop-blur-md border-t border-border-subtle flex items-center justify-around px-1 z-40 pb-[env(safe-area-inset-bottom)] shadow-lg"
    >
      {mobileNavItems.map((item) => {
        const Icon = item.icon;
        const isActive = currentView === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            className={`flex flex-col items-center justify-center min-w-[44px] min-h-[44px] px-1.5 py-1 rounded-xl text-[10px] font-medium transition-all ${
              isActive
                ? 'text-accent font-bold bg-accent/10 shadow-xs'
                : 'text-text-muted hover:text-text-main active:scale-95'
            }`}
          >
            <Icon className={`w-5 h-5 mb-0.5 shrink-0 ${isActive ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
            <span className="truncate max-w-[56px] text-center">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
