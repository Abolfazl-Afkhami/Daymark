import { Award, BookOpen, CheckSquare, Clock, Target } from 'lucide-react';
import { useApp } from '@/application/stores/AppContext';
import { useI18n } from '@/i18n';

export function QuickLaunchpad() {
  const { navigate } = useApp();
  const { t } = useI18n();

  const items = [
    {
      id: 'focus',
      title: t.today.quickFocus,
      desc: t.today.quickFocusDesc,
      icon: Clock,
      accentBg: 'bg-blue-500/12 text-blue-500',
      onClick: () => navigate('focus'),
    },
    {
      id: 'practice',
      title: t.today.quickPractice,
      desc: t.today.quickPracticeDesc,
      icon: CheckSquare,
      accentBg: 'bg-emerald-500/12 text-emerald-500',
      onClick: () => navigate('vault', { vaultTab: 'practice' }),
    },
    {
      id: 'exams',
      title: t.today.quickExam,
      desc: t.today.quickExamDesc,
      icon: Award,
      accentBg: 'bg-amber-500/12 text-amber-500',
      onClick: () => navigate('vault', { vaultTab: 'exams' }),
    },
    {
      id: 'vault',
      title: t.today.quickNote,
      desc: t.today.quickNoteDesc,
      icon: BookOpen,
      accentBg: 'bg-purple-500/12 text-purple-500',
      onClick: () => navigate('vault', { vaultTab: 'vault' }),
    },
    {
      id: 'goals',
      title: t.today.quickGoals,
      desc: t.today.quickGoalsDesc,
      icon: Target,
      accentBg: 'bg-rose-500/12 text-rose-500',
      onClick: () => navigate('goals'),
    },
  ];

  return (
    <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            onClick={item.onClick}
            className="group flex flex-col items-start gap-2.5 p-3.5 rounded-2xl bg-surface border border-border-subtle hover:border-accent/50 hover:bg-elevated/40 shadow-xs transition-all text-start"
          >
            <div className={`p-2 rounded-xl ${item.accentBg} transition-transform group-hover:scale-105`}>
              <Icon className="w-4 h-4" />
            </div>
            <div className="min-w-0 w-full">
              <div className="font-display font-bold text-xs text-text-main truncate">
                {item.title}
              </div>
              <div className="text-[11px] text-text-muted truncate mt-0.5">{item.desc}</div>
            </div>
          </button>
        );
      })}
    </section>
  );
}
