import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Target } from 'lucide-react';
import { goalService } from '@/application/services/goal-service';
import type { EnrichedGoal } from '@/application/services/goal-service';
import { daymarkRepository } from '@/infrastructure/repositories/daymark-repository';
import type { CategoryRow, GoalRow, HabitRow } from '@/infrastructure/db/schema';
import type { CalendarSystem } from '@/domain/calendar/format-date';
import { formatDigits } from '@/domain/calendar/format-date';
import { useApp } from '@/application/stores/AppContext';
import { useToast } from '@/application/stores/ToastContext';
import { useI18n } from '@/i18n';
import { GoalCard } from '@/components/goals/GoalCard';
import { Modal } from '@/components/ui/Dialog';
import { Select } from '@/components/ui/Select';
import { DatePicker } from '@/components/ui/DatePicker';
import { cn } from '@/lib/cn';

type GoalFilter = 'ACTIVE' | 'COMPLETED' | 'ALL';

export function GoalsView() {
  const { preferences, logicalToday, dataRevision, bumpDataRevision } = useApp();
  const { t, locale } = useI18n();
  const toast = useToast();

  const [filter, setFilter] = useState<GoalFilter>('ACTIVE');
  const [goals, setGoals] = useState<EnrichedGoal[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [habits, setHabits] = useState<HabitRow[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Create form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('cat_academic');
  const [progressSource, setProgressSource] = useState<GoalRow['progressSource']>('MANUAL');
  const [linkedHabitId, setLinkedHabitId] = useState('');
  const [targetValue, setTargetValue] = useState('100');
  const [unit, setUnit] = useState('');
  const [deadlineDate, setDeadlineDate] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [goalList, catList, habitList] = await Promise.all([
        goalService.listEnrichedGoals(),
        daymarkRepository.listCategories(),
        daymarkRepository.listHabits(),
      ]);
      setGoals(goalList);
      setCategories(catList);
      setHabits(habitList.filter((h) => h.status !== 'ARCHIVED'));
    } catch (err) {
      toast.error(err);
    }
  }, [toast]);

  useEffect(() => {
    void loadData();
  }, [loadData, dataRevision]);

  const categoryOptions = useMemo(
    () =>
      categories.map((c) => ({
        value: c.id,
        label: t(`category.${c.id}`, c.name),
        colorDot: c.colorHex,
      })),
    [categories, t]
  );

  const sourceOptions = useMemo(
    () => [
      { value: 'MANUAL', label: t.goals.sourceManual },
      { value: 'SESSION_DURATION', label: t.goals.sourceSessionDuration },
      { value: 'SESSION_QUESTIONS', label: t.goals.sourceSessionQuestions },
      { value: 'HABIT_SUM', label: t.goals.sourceHabitSum },
      { value: 'PROJECT_TASKS', label: t.goals.sourceProjectTasks },
    ],
    [t.goals]
  );

  const habitOptions = useMemo(
    () => [
      { value: '', label: t.common.none },
      ...habits.map((h) => ({ value: h.id, label: h.name })),
    ],
    [habits, t.common.none]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await goalService.createGoal({
        title: title.trim(),
        description: description.trim() || null,
        categoryId,
        progressSource,
        linkedHabitId: progressSource === 'HABIT_SUM' && linkedHabitId ? linkedHabitId : null,
        targetValue: Math.max(0.1, Number(targetValue) || 1),
        unit: unit.trim() || t.common.unit,
        deadlineDate: deadlineDate || null,
      });
      setTitle('');
      setDescription('');
      setTargetValue('100');
      setUnit('');
      setDeadlineDate('');
      setProgressSource('MANUAL');
      setLinkedHabitId('');
      setCreateOpen(false);
      toast.success(t.common.success);
      bumpDataRevision();
    } catch (err) {
      toast.error(err);
    } finally {
      setSaving(false);
    }
  };

  const visibleGoals = goals.filter((g) => {
    if (filter === 'ACTIVE') return !g.isCompleted && g.status !== 'ABANDONED';
    if (filter === 'COMPLETED') return g.isCompleted;
    return true;
  });

  const calSystem = preferences.calendarSystem as CalendarSystem;

  return (
    <div className="space-y-6 pb-8">
      <div data-tour="goals-header" className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-text-main tracking-tight">
            {t.goals.title}
          </h2>
          <p className="text-xs text-text-muted mt-1">{t.goals.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold shadow-xs transition-all active:scale-[0.98]"
        >
          <Plus className="w-4 h-4" />
          <span>{t.goals.newGoal}</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="inline-flex items-center p-1 rounded-xl bg-surface border border-border-subtle">
        {(
          [
            {
              id: 'ACTIVE',
              label: t.common.active,
              count: goals.filter((g) => !g.isCompleted).length,
            },
            {
              id: 'COMPLETED',
              label: t.common.completed,
              count: goals.filter((g) => g.isCompleted).length,
            },
            { id: 'ALL', label: t.common.all, count: goals.length },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={cn(
              'flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors',
              filter === tab.id
                ? 'bg-accent text-white shadow-xs'
                : 'text-text-muted hover:text-text-main'
            )}
          >
            <span>{tab.label}</span>
            <span className="font-mono text-[10px] opacity-85">
              {formatDigits(tab.count, locale)}
            </span>
          </button>
        ))}
      </div>

      {/* Goals Grid */}
      {visibleGoals.length === 0 ? (
        <div className="bg-surface border border-dashed border-border-subtle rounded-2xl p-12 text-center space-y-3">
          <Target className="w-8 h-8 text-text-muted mx-auto opacity-50" />
          <p className="text-xs text-text-muted">{t.goals.noGoalsYet}</p>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="px-4 py-2 rounded-xl bg-accent-soft text-accent hover:bg-accent hover:text-white text-xs font-bold transition-colors"
          >
            {t.goals.newGoal}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
          {visibleGoals.map((goal) => (
            <GoalCard key={goal.id} goal={goal} onRefresh={bumpDataRevision} />
          ))}
        </div>
      )}

      {/* Create Goal Modal */}
      <Modal
        open={createOpen}
        onOpenChange={setCreateOpen}
        title={t.goals.newGoal}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={(e) => void handleCreate(e)} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-text-muted">{t.common.title}</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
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
              value={description}
              onChange={(e) => setDescription(e.target.value)}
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
                value={categoryId}
                onValueChange={setCategoryId}
                options={categoryOptions}
                ariaLabel={t.focus.categoryLabel}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-text-muted">
                {t.goals.progressFrom}
              </label>
              <Select
                value={progressSource}
                onValueChange={(v) => setProgressSource(v as GoalRow['progressSource'])}
                options={sourceOptions}
                ariaLabel={t.goals.progressFrom}
              />
            </div>
          </div>

          {progressSource === 'HABIT_SUM' && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-text-muted">
                {t.goals.linkedHabitLabel}
              </label>
              <Select
                value={linkedHabitId}
                onValueChange={setLinkedHabitId}
                options={habitOptions}
                ariaLabel={t.goals.linkedHabitLabel}
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-text-muted">
                {t.common.targetValue}
              </label>
              <input
                type="number"
                min={0.1}
                step="any"
                required
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-canvas border border-border-subtle text-sm font-mono text-text-main focus:outline-none focus:border-accent"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-text-muted">{t.common.unit}</label>
              <input
                type="text"
                required
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder={t.common.unitPlaceholder}
                className="w-full h-10 px-3 rounded-xl bg-canvas border border-border-subtle text-xs text-text-main placeholder:text-text-muted focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-text-muted">
              {t.goals.deadline} ({t.common.optional})
            </label>
            <DatePicker
              value={deadlineDate}
              onChange={setDeadlineDate}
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
              disabled={saving || !title.trim()}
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
