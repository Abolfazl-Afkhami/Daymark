import React, { useMemo, useState } from 'react';
import { Check, Circle, ListTodo, Plus } from 'lucide-react';
import type { TodayTaskItem } from '@/application/services/dashboard-service';
import type { TaskRow } from '@/infrastructure/db/schema';
import { projectService } from '@/application/services/project-service';
import { useApp } from '@/application/stores/AppContext';
import { useToast } from '@/application/stores/ToastContext';
import { useI18n } from '@/i18n';
import { Select } from '@/components/ui/Select';
import { DeleteConfirmButton } from '@/components/ui/DeleteConfirmButton';
import { cn } from '@/lib/cn';

interface TodayTasksCardProps {
  tasks: TodayTaskItem[];
  onRefresh: () => void;
}

const PRIORITY_COLORS: Record<TaskRow['priority'], string> = {
  LOW: 'bg-elevated text-text-muted',
  MEDIUM: 'bg-blue-500/12 text-blue-500',
  HIGH: 'bg-amber-500/15 text-amber-500',
  CRITICAL: 'bg-rose-500/15 text-rose-500',
};

export function TodayTasksCard({ tasks, onRefresh }: TodayTasksCardProps) {
  const { logicalToday } = useApp();
  const { t } = useI18n();
  const toast = useToast();

  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<TaskRow['priority']>('MEDIUM');
  const [adding, setAdding] = useState(false);

  const priorityOptions = useMemo(
    () => [
      { value: 'LOW', label: t.common.low, colorDot: '#64748B' },
      { value: 'MEDIUM', label: t.common.medium, colorDot: '#3B82F6' },
      { value: 'HIGH', label: t.common.high, colorDot: '#F59E0B' },
      { value: 'CRITICAL', label: t.common.critical, colorDot: '#F43F5E' },
    ],
    [t.common]
  );

  const priorityLabel = (p: TaskRow['priority']) => {
    if (p === 'LOW') return t.common.low;
    if (p === 'HIGH') return t.common.high;
    if (p === 'CRITICAL') return t.common.critical;
    return t.common.medium;
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setAdding(true);
    try {
      await projectService.createStandaloneDailyTask(title.trim(), logicalToday, priority);
      setTitle('');
      onRefresh();
    } catch (err) {
      toast.error(err);
    } finally {
      setAdding(false);
    }
  };

  const handleToggle = async (task: TodayTaskItem) => {
    try {
      await projectService.toggleTask(task.id, task.status);
      onRefresh();
    } catch (err) {
      toast.error(err);
    }
  };

  const handleDelete = async (taskId: string) => {
    try {
      await projectService.deleteTask(taskId);
      onRefresh();
    } catch (err) {
      toast.error(err);
    }
  };

  return (
    <div className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-card flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display font-bold text-sm text-text-main flex items-center gap-2">
          <ListTodo className="w-4 h-4 text-accent" />
          <span>{t.today.todayTasksTitle}</span>
        </h3>
      </div>

      {/* Quick Add Form */}
      <form onSubmit={(e) => void handleAdd(e)} className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t.today.quickAddTaskPlaceholder}
          className="flex-1 h-9 px-3 rounded-xl bg-canvas border border-border-subtle text-xs text-text-main placeholder:text-text-muted focus:outline-none focus:border-accent"
        />
        <div className="flex items-center gap-2">
          <div className="w-32 shrink-0">
            <Select
              size="sm"
              value={priority}
              onValueChange={(v) => setPriority(v as TaskRow['priority'])}
              options={priorityOptions}
              ariaLabel={t.common.priority}
            />
          </div>
          <button
            type="submit"
            disabled={adding || !title.trim()}
            className="h-9 px-3.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.common.add}</span>
          </button>
        </div>
      </form>

      {/* Tasks List */}
      {tasks.length === 0 ? (
        <div className="py-8 text-center text-xs text-text-muted border border-dashed border-border-subtle rounded-xl">
          {t.today.noTasksToday}
        </div>
      ) : (
        <div className="space-y-2">
          {tasks.map((task) => {
            const done = task.status === 'DONE';
            return (
              <div
                key={task.id}
                className={cn(
                  'flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border transition-colors',
                  done
                    ? 'bg-canvas/50 border-border-subtle opacity-70'
                    : 'bg-canvas border-border-subtle hover:border-border-strong'
                )}
              >
                <button
                  type="button"
                  onClick={() => void handleToggle(task)}
                  className="flex items-center gap-2.5 min-w-0 flex-1 text-start"
                >
                  {done ? (
                    <span className="w-5 h-5 rounded-md bg-status-complete text-white flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5 stroke-[2.8]" />
                    </span>
                  ) : (
                    <Circle className="w-5 h-5 text-text-muted shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div
                      className={cn(
                        'text-xs font-medium truncate',
                        done ? 'line-through text-text-muted' : 'text-text-main'
                      )}
                    >
                      {task.title}
                    </div>
                    {task.projectTitle && (
                      <div className="text-[10px] text-text-muted truncate mt-0.5">
                        {task.projectTitle}
                      </div>
                    )}
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={cn(
                      'px-2 py-0.5 rounded-md text-[10px] font-bold',
                      PRIORITY_COLORS[task.priority]
                    )}
                  >
                    {priorityLabel(task.priority)}
                  </span>
                  <DeleteConfirmButton
                    onDelete={() => handleDelete(task.id)}
                    itemLabel={task.title}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
