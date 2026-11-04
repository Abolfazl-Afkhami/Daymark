// src/components/today/TodayTasksCard.tsx
import React, { useState } from 'react';
import {
  toggleTaskAction,
  createStandaloneDailyTaskAction,
} from '@/application/actions/project-actions';
import { deleteTaskAction } from '@/application/actions/delete-actions';
import { useI18n } from '@/lib/i18n';
import {
  CheckCircle2,
  Circle,
  ListTodo,
  Plus,
  Trash2,
  Tag,
} from 'lucide-react';

export interface TodayTaskItem {
  id: string;
  projectId?: string | null;
  projectTitle?: string | null;
  title: string;
  status: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  dueDate?: string | null;
  scheduledDate?: string | null;
}

interface Props {
  tasks: TodayTaskItem[];
  todayCivilDate: string;
  onRefresh: () => void;
}

export function TodayTasksCard({ tasks, todayCivilDate, onRefresh }: Props) {
  const { t } = useI18n();
  const [newTitle, setNewTitle] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleToggle = async (taskId: string, currentStatus: string) => {
    await toggleTaskAction(taskId, currentStatus);
    onRefresh();
  };

  const handleDelete = async (taskId: string) => {
    await deleteTaskAction(taskId);
    onRefresh();
  };

  const handleCreateStandalone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await createStandaloneDailyTaskAction(newTitle.trim(), todayCivilDate);
      setNewTitle('');
      onRefresh();
    } finally {
      setIsSubmitting(false);
    }
  };

  const getPriorityBadge = (priority: TodayTaskItem['priority']) => {
    switch (priority) {
      case 'CRITICAL':
        return 'text-rose-600 bg-rose-500/10 border-rose-500/20';
      case 'HIGH':
        return 'text-amber-600 bg-amber-500/10 border-amber-500/20';
      case 'LOW':
        return 'text-slate-500 bg-slate-500/10 border-slate-500/20';
      default:
        return 'text-accent bg-accent/10 border-accent/20';
    }
  };

  return (
    <div className="p-5 rounded-2xl bg-surface border border-border-subtle shadow-xs space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ListTodo className="w-5 h-5 text-accent" />
          <h3 className="text-sm font-bold text-text-main">
            {t('today.todayTasksTitle')}
          </h3>
        </div>
        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-elevated text-text-muted">
          {tasks.filter((t) => t.status === 'DONE').length} / {tasks.length}
        </span>
      </div>

      {/* Quick Add Standalone Task Input Form */}
      <form onSubmit={handleCreateStandalone} className="flex items-center gap-2">
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder={t('today.quickAddTaskPlaceholder')}
          className="flex-1 px-3.5 py-2 text-xs rounded-xl bg-elevated border border-border-subtle text-text-main focus:border-accent focus:outline-none transition-colors"
        />
        <button
          type="submit"
          disabled={!newTitle.trim() || isSubmitting}
          className="py-2 px-3.5 rounded-xl bg-accent hover:opacity-95 text-white font-bold text-xs shadow-xs flex items-center gap-1.5 transition-transform active:scale-95 disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">{t('today.addStandaloneTask')}</span>
        </button>
      </form>

      {/* Tasks List */}
      {tasks.length === 0 ? (
        <div className="p-6 rounded-xl bg-elevated/30 border border-dashed border-border-subtle text-center">
          <p className="text-xs text-text-muted">{t('today.noTasksToday')}</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-72 overflow-y-auto pe-1">
          {tasks.map((task) => {
            const isDone = task.status === 'DONE';
            return (
              <div
                key={task.id}
                className={`flex items-center justify-between gap-3 p-3 rounded-xl border transition-all ${
                  isDone
                    ? 'bg-status-complete/5 border-status-complete/20 opacity-70'
                    : 'bg-elevated/40 border-border-subtle hover:border-accent/40'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => handleToggle(task.id, task.status)}
                    className="shrink-0 text-text-muted hover:text-accent transition-colors"
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-5 h-5 text-status-complete" />
                    ) : (
                      <Circle className="w-5 h-5 text-text-muted" />
                    )}
                  </button>

                  <div className="flex flex-col min-w-0">
                    <span
                      className={`text-xs font-semibold truncate ${
                        isDone ? 'line-through text-text-muted' : 'text-text-main'
                      }`}
                    >
                      {task.title}
                    </span>
                    {task.projectTitle && (
                      <span className="text-[10px] text-text-muted flex items-center gap-1">
                        <Tag className="w-3 h-3" />
                        {task.projectTitle}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${getPriorityBadge(
                      task.priority
                    )}`}
                  >
                    {task.priority}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(task.id)}
                    className="p-1 rounded-lg text-text-muted hover:text-status-missed hover:bg-status-missed/10 transition-colors"
                    title={t('common.delete')}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
