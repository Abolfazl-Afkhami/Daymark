import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Calendar, Check, Circle, FolderKanban, Plus, Target } from 'lucide-react';
import { projectService } from '@/application/services/project-service';
import type { EnrichedProject } from '@/application/services/project-service';
import { daymarkRepository } from '@/infrastructure/repositories/daymark-repository';
import type { CategoryRow, GoalRow, ProjectRow, TaskRow } from '@/infrastructure/db/schema';
import { formatDateBySystem, formatDigits } from '@/domain/calendar/format-date';
import type { CalendarSystem } from '@/domain/calendar/format-date';
import { useApp } from '@/application/stores/AppContext';
import { useToast } from '@/application/stores/ToastContext';
import { useI18n } from '@/i18n';
import { Modal } from '@/components/ui/Dialog';
import { Select } from '@/components/ui/Select';
import { DatePicker } from '@/components/ui/DatePicker';
import { DeleteConfirmButton } from '@/components/ui/DeleteConfirmButton';
import { cn } from '@/lib/cn';

const PRIORITY_BADGE: Record<TaskRow['priority'], string> = {
  LOW: 'bg-elevated text-text-muted',
  MEDIUM: 'bg-blue-500/12 text-blue-500',
  HIGH: 'bg-amber-500/15 text-amber-500',
  CRITICAL: 'bg-rose-500/15 text-rose-500',
};

export function ProjectsView() {
  const { preferences, logicalToday, dataRevision, bumpDataRevision } = useApp();
  const { t, locale } = useI18n();
  const toast = useToast();

  const [projects, setProjects] = useState<EnrichedProject[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [goals, setGoals] = useState<GoalRow[]>([]);

  // Create project modal
  const [createOpen, setCreateOpen] = useState(false);
  const [projTitle, setProjTitle] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projCatId, setProjCatId] = useState('cat_programming');
  const [projGoalId, setProjGoalId] = useState('');
  const [projDeadline, setProjDeadline] = useState('');
  const [savingProj, setSavingProj] = useState(false);

  // Add task form
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskRow['priority']>('MEDIUM');
  const [taskDue, setTaskDue] = useState('');
  const [addingTask, setAddingTask] = useState(false);

  const loadProjects = useCallback(async () => {
    try {
      const [projList, catList, goalList] = await Promise.all([
        projectService.listEnrichedProjects(),
        daymarkRepository.listCategories(),
        daymarkRepository.listGoals(),
      ]);
      setProjects(projList);
      setCategories(catList);
      setGoals(goalList);
      setSelectedProjectId((prev) => {
        if (prev && projList.some((p) => p.id === prev)) return prev;
        return projList[0]?.id ?? null;
      });
    } catch (err) {
      toast.error(err);
    }
  }, [toast]);

  const loadTasks = useCallback(async (projId: string | null) => {
    if (!projId) {
      setTasks([]);
      return;
    }
    try {
      const list = await projectService.listProjectTasks(projId);
      setTasks(list);
    } catch (err) {
      toast.error(err);
    }
  }, [toast]);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects, dataRevision]);

  useEffect(() => {
    void loadTasks(selectedProjectId);
  }, [loadTasks, selectedProjectId, dataRevision]);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) ?? null,
    [projects, selectedProjectId]
  );

  const categoryOptions = useMemo(
    () =>
      categories.map((c) => ({
        value: c.id,
        label: t(`category.${c.id}`, c.name),
        colorDot: c.colorHex,
      })),
    [categories, t]
  );

  const goalOptions = useMemo(
    () => [
      { value: '', label: t.focus.noDirectGoal },
      ...goals.map((g) => ({ value: g.id, label: g.title })),
    ],
    [goals, t.focus.noDirectGoal]
  );

  const priorityOptions = useMemo(
    () => [
      { value: 'LOW', label: t.projects.priorityLow, colorDot: '#64748B' },
      { value: 'MEDIUM', label: t.projects.priorityMedium, colorDot: '#3B82F6' },
      { value: 'HIGH', label: t.projects.priorityHigh, colorDot: '#F59E0B' },
      { value: 'CRITICAL', label: t.projects.priorityCritical, colorDot: '#F43F5E' },
    ],
    [t.projects]
  );

  const statusOptions = useMemo(
    () => [
      { value: 'ACTIVE', label: t.common.active },
      { value: 'ON_HOLD', label: t.common.paused },
      { value: 'COMPLETED', label: t.common.completed },
      { value: 'ARCHIVED', label: t.common.archived },
    ],
    [t.common]
  );

  const priorityLabel = (p: TaskRow['priority']) => {
    if (p === 'LOW') return t.projects.priorityLow;
    if (p === 'HIGH') return t.projects.priorityHigh;
    if (p === 'CRITICAL') return t.projects.priorityCritical;
    return t.projects.priorityMedium;
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projTitle.trim()) return;
    setSavingProj(true);
    try {
      const created = await projectService.createProject({
        title: projTitle.trim(),
        description: projDesc.trim() || null,
        categoryId: projCatId,
        goalId: projGoalId || null,
        deadlineDate: projDeadline || null,
      });
      setProjTitle('');
      setProjDesc('');
      setProjGoalId('');
      setProjDeadline('');
      setCreateOpen(false);
      setSelectedProjectId(created.id);
      toast.success(t.common.success);
      bumpDataRevision();
    } catch (err) {
      toast.error(err);
    } finally {
      setSavingProj(false);
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId || !taskTitle.trim()) return;
    setAddingTask(true);
    try {
      await projectService.createTask({
        projectId: selectedProjectId,
        goalId: selectedProject?.goalId ?? null,
        title: taskTitle.trim(),
        priority: taskPriority,
        dueDate: taskDue || null,
      });
      setTaskTitle('');
      setTaskDue('');
      bumpDataRevision();
    } catch (err) {
      toast.error(err);
    } finally {
      setAddingTask(false);
    }
  };

  const calSystem = preferences.calendarSystem as CalendarSystem;

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-text-main tracking-tight">
            {t.projects.title}
          </h2>
          <p className="text-xs text-text-muted mt-1">{t.projects.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold shadow-xs transition-all active:scale-[0.98]"
        >
          <Plus className="w-4 h-4" />
          <span>{t.projects.newProject}</span>
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="bg-surface border border-dashed border-border-subtle rounded-2xl p-12 text-center space-y-3">
          <FolderKanban className="w-8 h-8 text-text-muted mx-auto opacity-50" />
          <p className="text-xs text-text-muted">{t.projects.noProjectsYet}</p>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="px-4 py-2 rounded-xl bg-accent-soft text-accent hover:bg-accent hover:text-white text-xs font-bold transition-colors"
          >
            {t.projects.newProject}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Pane: Projects List */}
          <div className="lg:col-span-4 2xl:col-span-3 space-y-3">
            {projects.map((p) => {
              const active = p.id === selectedProjectId;
              const pct =
                p.totalTasks > 0 ? Math.round((p.completedTasks / p.totalTasks) * 100) : 0;

              return (
                <div
                  key={p.id}
                  onClick={() => setSelectedProjectId(p.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setSelectedProjectId(p.id);
                  }}
                  className={cn(
                    'rounded-2xl border p-4 cursor-pointer transition-all space-y-3',
                    active
                      ? 'bg-surface border-accent shadow-card ring-1 ring-accent/20'
                      : 'bg-surface/80 border-border-subtle hover:border-border-strong'
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: p.categoryColor }}
                        />
                        <h3 className="font-display font-bold text-sm text-text-main truncate">
                          {p.title}
                        </h3>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-text-muted">
                        <span>{t(`category.${p.categoryId}`, p.categoryName)}</span>
                        {p.goalTitle && (
                          <span className="inline-flex items-center gap-1 text-accent font-medium">
                            <Target className="w-3 h-3" />
                            {p.goalTitle}
                          </span>
                        )}
                      </div>
                    </div>

                    <DeleteConfirmButton
                      onDelete={async () => {
                        await projectService.deleteProject(p.id);
                        bumpDataRevision();
                      }}
                      itemLabel={p.title}
                    />
                  </div>

                  {/* Progress */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-text-muted">
                      <span>
                        {t.projects.tasksCompletedCount
                          .replace('{done}', formatDigits(p.completedTasks, locale))
                          .replace('{total}', formatDigits(p.totalTasks, locale))}
                      </span>
                      <span className="font-bold text-accent">{formatDigits(`${pct}%`, locale)}</span>
                    </div>
                    <div className="h-1.5 w-full bg-elevated rounded-full overflow-hidden">
                      <div
                        className="h-full bg-accent rounded-full transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Pane: Active Project Task Checklist */}
          <div className="lg:col-span-8 2xl:col-span-9 bg-surface border border-border-subtle rounded-2xl p-5 shadow-card space-y-5">
            {!selectedProject ? (
              <div className="py-12 text-center text-xs text-text-muted">
                {t.projects.selectProjectPrompt}
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-border-subtle">
                  <div className="min-w-0 space-y-1">
                    <h3 className="font-display font-bold text-base text-text-main">
                      {selectedProject.title}
                    </h3>
                    {selectedProject.description && (
                      <p className="text-xs text-text-muted">{selectedProject.description}</p>
                    )}
                    {selectedProject.deadlineDate && (
                      <div className="inline-flex items-center gap-1.5 text-[11px] text-text-muted pt-0.5">
                        <Calendar className="w-3.5 h-3.5 text-accent" />
                        <span>
                          {t.goals.deadline}:{' '}
                          <strong className="font-mono text-text-main">
                            {formatDateBySystem(
                              selectedProject.deadlineDate,
                              calSystem,
                              locale,
                              preferences.hijriOffset,
                              'medium'
                            )}
                          </strong>
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="w-36 shrink-0">
                    <Select
                      size="sm"
                      value={selectedProject.status}
                      onValueChange={async (v) => {
                        await projectService.updateProjectStatus(
                          selectedProject.id,
                          v as ProjectRow['status']
                        );
                        bumpDataRevision();
                      }}
                      options={statusOptions}
                      ariaLabel={t.common.status}
                    />
                  </div>
                </div>

                {/* Add Task Form */}
                <form onSubmit={(e) => void handleAddTask(e)} className="space-y-2.5">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={taskTitle}
                      onChange={(e) => setTaskTitle(e.target.value)}
                      placeholder={t.projects.newTaskPlaceholder}
                      className="flex-1 h-10 px-3.5 rounded-xl bg-canvas border border-border-subtle text-xs text-text-main placeholder:text-text-muted focus:outline-none focus:border-accent"
                    />
                    <div className="w-full sm:w-32">
                      <Select
                        value={taskPriority}
                        onValueChange={(v) => setTaskPriority(v as TaskRow['priority'])}
                        options={priorityOptions}
                        ariaLabel={t.common.priority}
                      />
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <div className="flex-1">
                      <DatePicker
                        value={taskDue}
                        onChange={setTaskDue}
                        allowClear
                        calendarSystem={calSystem}
                        hijriOffset={preferences.hijriOffset}
                        weekStartDay={preferences.weekStartDay}
                        todayCivilDate={logicalToday}
                        placeholder={`${t.goals.deadline} (${t.common.optional})`}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={addingTask || !taskTitle.trim()}
                      className="h-10 px-4 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50 shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{t.common.add}</span>
                    </button>
                  </div>
                </form>

                {/* Tasks List */}
                {tasks.length === 0 ? (
                  <div className="py-10 text-center text-xs text-text-muted border border-dashed border-border-subtle rounded-xl">
                    {t.projects.noTasks}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {tasks.map((task) => {
                      const done = task.status === 'DONE';
                      return (
                        <div
                          key={task.id}
                          className={cn(
                            'flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border transition-colors',
                            done
                              ? 'bg-canvas/50 border-border-subtle opacity-70'
                              : 'bg-canvas border-border-subtle hover:border-border-strong'
                          )}
                        >
                          <button
                            type="button"
                            onClick={async () => {
                              await projectService.toggleTask(task.id, task.status);
                              bumpDataRevision();
                            }}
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
                              {task.dueDate && (
                                <div className="text-[10px] font-mono text-text-muted mt-0.5">
                                  {formatDateBySystem(
                                    task.dueDate,
                                    calSystem,
                                    locale,
                                    preferences.hijriOffset,
                                    'short'
                                  )}
                                </div>
                              )}
                            </div>
                          </button>

                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={cn(
                                'px-2 py-0.5 rounded-md text-[10px] font-bold',
                                PRIORITY_BADGE[task.priority]
                              )}
                            >
                              {priorityLabel(task.priority)}
                            </span>
                            <DeleteConfirmButton
                              onDelete={async () => {
                                await projectService.deleteTask(task.id);
                                bumpDataRevision();
                              }}
                              itemLabel={task.title}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Create Project Modal */}
      <Modal
        open={createOpen}
        onOpenChange={setCreateOpen}
        title={t.projects.newProject}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={(e) => void handleCreateProject(e)} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-text-muted">{t.common.title}</label>
            <input
              type="text"
              required
              value={projTitle}
              onChange={(e) => setProjTitle(e.target.value)}
              placeholder={t.common.titlePlaceholder}
              className="w-full h-10 px-3.5 rounded-xl bg-canvas border border-border-subtle text-sm text-text-main placeholder:text-text-muted focus:outline-none focus:border-accent"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-text-muted">
              {t.common.description} ({t.common.optional})
            </label>
            <input
              type="text"
              value={projDesc}
              onChange={(e) => setProjDesc(e.target.value)}
              placeholder={t.common.descPlaceholder}
              className="w-full h-10 px-3.5 rounded-xl bg-canvas border border-border-subtle text-xs text-text-main placeholder:text-text-muted focus:outline-none focus:border-accent"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-text-muted">
                {t.focus.categoryLabel}
              </label>
              <Select
                value={projCatId}
                onValueChange={setProjCatId}
                options={categoryOptions}
                ariaLabel={t.focus.categoryLabel}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-text-muted">
                {t.projects.linkedGoalLabel}
              </label>
              <Select
                value={projGoalId}
                onValueChange={setProjGoalId}
                options={goalOptions}
                ariaLabel={t.projects.linkedGoalLabel}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-text-muted">
              {t.goals.deadline} ({t.common.optional})
            </label>
            <DatePicker
              value={projDeadline}
              onChange={setProjDeadline}
              allowClear
              calendarSystem={calSystem}
              hijriOffset={preferences.hijriOffset}
              weekStartDay={preferences.weekStartDay}
              todayCivilDate={logicalToday}
              ariaLabel={t.goals.deadline}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-text-muted hover:bg-elevated"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={savingProj || !projTitle.trim()}
              className="px-5 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold disabled:opacity-50"
            >
              {t.common.create}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
