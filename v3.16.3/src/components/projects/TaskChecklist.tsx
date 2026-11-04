import { useI18n } from '@/lib/i18n';
// src/components/projects/TaskChecklist.tsx
import React, { useState } from 'react';
import { Check, Plus, AlertCircle, Trash2 } from 'lucide-react';
import { toggleTaskAction, addTaskAction } from '@/application/actions/project-actions';
import { deleteTaskAction } from '@/application/actions/delete-actions';
import { DeleteConfirmButton } from '@/components/ui/DeleteConfirmButton';

interface TaskItem {
  id: string;
  title: string;
  status: string;
  priority: string;
  dueDate?: string | null;
  scheduledDate?: string | null;
}

interface Props {
  projectId?: string | null;
  tasks: TaskItem[];
  onRefresh?: () => void;
}

export function TaskChecklist({ projectId, tasks, onRefresh }: Props) {
  const { t } = useI18n();
  const [newTitle, setNewTitle] = useState('');
  const [priority, setPriority] = useState('MEDIUM');

  const handleToggle = async (taskId: string, currentStatus: string) => {
    await toggleTaskAction(taskId, currentStatus);
    onRefresh?.();
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    await addTaskAction({
      projectId: projectId || null,
      title: newTitle.trim(),
      priority: priority as any,
    });
    setNewTitle('');
    onRefresh?.();
  };

  const handleDeleteTask = async (taskId: string) => {
    await deleteTaskAction(taskId);
    onRefresh?.();
  };

  return (
    <div className="space-y-4">
      {/* Add Task Form */}
      <form onSubmit={handleAddTask} className="flex gap-2">
        <input
          type="text"
          placeholder={t('projects.newTaskPlaceholder')}
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          className="flex-1 px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm focus:outline-none focus:ring-1 focus:ring-accent"
        />
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className="px-2.5 py-2 rounded-lg border border-border-subtle bg-canvas text-xs focus:outline-none focus:ring-1 focus:ring-accent"
        >
          <option value="LOW">{t('projects.priorityLow')}</option>
          <option value="MEDIUM">{t('projects.priorityMedium')}</option>
          <option value="HIGH">{t('projects.priorityHigh')}</option>
          <option value="URGENT">{t('projects.priorityUrgent')}</option>
        </select>
        <button
          type="submit"
          disabled={!newTitle.trim()}
          className="px-3.5 py-2 rounded-lg bg-accent text-white font-medium text-xs hover:opacity-95 transition-opacity disabled:opacity-50 flex items-center gap-1"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t('common.add')}</span>
        </button>
      </form>

      {/* Task List */}
      <div className="space-y-2">
        {tasks.length === 0 ? (
          <div className="text-center py-6 text-text-muted text-xs border border-dashed border-border-subtle rounded-xl">
            {t('projects.noTasks')}
          </div>
        ) : (
          tasks.map((task) => {
            const isCompleted = task.status === 'DONE';

            return (
              <div
                key={task.id}
                className={`flex items-center justify-between p-3 rounded-lg border transition-all ${
                  isCompleted
                    ? 'bg-elevated/40 border-border-subtle opacity-70'
                    : 'bg-surface border-border-subtle hover:border-accent/30'
                }`}
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => handleToggle(task.id, task.status)}
                    className={`w-5 h-5 rounded border flex items-center justify-center transition-colors shrink-0 ${
                      isCompleted
                        ? 'bg-emerald-500 border-emerald-500 text-white'
                        : 'border-border-subtle hover:border-accent text-transparent'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <span
                    className={`text-sm truncate ${
                      isCompleted ? 'line-through text-text-muted' : 'text-text-main font-medium'
                    }`}
                  >
                    {task.title}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                      task.priority === 'URGENT'
                        ? 'bg-red-500/10 text-red-500'
                        : task.priority === 'HIGH'
                        ? 'bg-amber-500/10 text-amber-500'
                        : 'bg-elevated text-text-muted'
                    }`}
                  >
                    {task.priority === 'URGENT'
                      ? t('projects.priorityUrgent')
                      : task.priority === 'HIGH'
                      ? t('projects.priorityHigh')
                      : task.priority === 'LOW'
                      ? t('projects.priorityLow')
                      : t('projects.priorityMedium')}
                  </span>

                  <DeleteConfirmButton
                    itemLabel={task.title}
                    onDelete={() => handleDeleteTask(task.id)}
                    confirmText={t('common.delete')}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
