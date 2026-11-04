// src/components/today/QuickLaunchpad.tsx
import React from 'react';
import { Timer, BookOpen, FileSpreadsheet, Lightbulb, Target } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

interface QuickLaunchpadProps {
  onNavigate?: (view: string) => void;
}

export function QuickLaunchpad({ onNavigate }: QuickLaunchpadProps) {
  const { t } = useI18n();

  const launchActions = [
    {
      id: 'focus',
      label: t('today.quickFocus'),
      desc: t('today.quickFocusDesc'),
      icon: Timer,
      color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 hover:border-emerald-500/40',
    },
    {
      id: 'vault',
      label: t('today.quickPractice'),
      desc: t('today.quickPracticeDesc'),
      icon: BookOpen,
      color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20 hover:border-blue-500/40',
    },
    {
      id: 'vault',
      label: t('today.quickExam'),
      desc: t('today.quickExamDesc'),
      icon: FileSpreadsheet,
      color: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20 hover:border-purple-500/40',
    },
    {
      id: 'vault',
      label: t('today.quickNote'),
      desc: t('today.quickNoteDesc'),
      icon: Lightbulb,
      color: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 hover:border-amber-500/40',
    },
    {
      id: 'goals',
      label: t('today.quickGoals'),
      desc: t('today.quickGoalsDesc'),
      icon: Target,
      color: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20 hover:border-rose-500/40',
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
      {launchActions.map((action, idx) => {
        const Icon = action.icon;
        return (
          <button
            key={idx}
            type="button"
            onClick={() => onNavigate?.(action.id)}
            className={`p-3 rounded-xl border bg-surface transition-all flex flex-col justify-between text-start group shadow-xs hover:shadow-md hover:-translate-y-0.5 ${action.color}`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs">{action.label}</span>
              <div className="p-1.5 rounded-lg bg-surface/80 group-hover:bg-surface transition-colors">
                <Icon className="w-4 h-4" />
              </div>
            </div>
            <p className="text-[10px] text-text-muted mt-2 truncate line-clamp-1">
              {action.desc}
            </p>
          </button>
        );
      })}
    </div>
  );
}
