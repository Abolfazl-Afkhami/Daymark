// src/views/GoalsView.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { db } from '@/db/client';
import { goals, categories } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';
import { createGoalAction } from '@/application/actions/goal-actions';
import { GoalCard } from '@/components/goals/GoalCard';
import { Plus, Target, CheckCircle2, X } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

export function GoalsView() {
  const { t } = useI18n();
  const [loading, setLoading] = useState(true);
  const [allGoals, setAllGoals] = useState<any[]>([]);
  const [allCategories, setAllCategories] = useState<any[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'ACTIVE' | 'COMPLETED'>('ACTIVE');
  const [showModal, setShowModal] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [targetValue, setTargetValue] = useState('500');
  const [unit, setUnit] = useState('');
  const [deadlineDate, setDeadlineDate] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const cats = await db.select().from(categories).all();
      setAllCategories(cats);
      if (cats.length > 0 && !categoryId) {
        setCategoryId(cats[0]!.id);
      }

      const gls = await db
        .select({
          id: goals.id,
          title: goals.title,
          status: goals.status,
          targetValue: goals.targetValue,
          currentValue: goals.manualCurrentValue,
          unit: goals.unit,
          progressSource: goals.progressSource,
          startDate: goals.startDate,
          deadlineDate: goals.deadlineDate,
          categoryId: goals.categoryId,
          categoryName: categories.name,
          categoryColor: categories.colorHex,
        })
        .from(goals)
        .innerJoin(categories, eq(goals.categoryId, categories.id))
        .orderBy(desc(goals.createdAt))
        .all();

      setAllGoals(gls);
    } catch (err) {
      console.error('Failed to load goals:', err);
    } finally {
      setLoading(false);
    }
  }, [categoryId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !targetValue) return;

    setIsSubmitting(true);
    const res = await createGoalAction({
      title: title.trim(),
      categoryId: categoryId || allCategories[0]?.id || '',
      targetValue: Number(targetValue) || 1,
      unit: unit.trim(),
      deadlineDate: deadlineDate || null,
    });
    setIsSubmitting(false);

    if (res && res.success) {
      setShowModal(false);
      setTitle('');
      loadData();
    }
  };

  const filteredGoals = allGoals.filter((g) => {
    if (filter === 'ACTIVE') return g.status === 'ACTIVE';
    if (filter === 'COMPLETED') return g.status === 'COMPLETED';
    return true;
  });

  if (loading) {
    return <div className="p-8 text-center text-xs text-text-muted">{t.common.loading}</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-text-main">
            {t.goals.title}
          </h2>
          <p className="text-xs text-text-muted mt-0.5">
            {t.goals.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex bg-elevated rounded-lg p-0.5 border border-border-subtle">
            <button
              type="button"
              onClick={() => setFilter('ACTIVE')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                filter === 'ACTIVE'
                  ? 'bg-surface text-text-main shadow-xs'
                  : 'text-text-muted hover:text-text-main'
              }`}
            >
              {t.common.active} ({allGoals.filter((g) => g.status === 'ACTIVE').length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('COMPLETED')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                filter === 'COMPLETED'
                  ? 'bg-surface text-text-main shadow-xs'
                  : 'text-text-muted hover:text-text-main'
              }`}
            >
              {t.common.completed} ({allGoals.filter((g) => g.status === 'COMPLETED').length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent text-white font-medium text-xs hover:opacity-95 shadow-xs transition-opacity"
          >
            <Plus className="w-4 h-4" />
            <span>{t.goals.newGoal}</span>
          </button>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredGoals.length === 0 ? (
          <div className="col-span-full text-center py-12 text-xs text-text-muted border border-dashed border-border-subtle rounded-xl space-y-2">
            <Target className="w-8 h-8 mx-auto opacity-30" />
            <p>{t.goals.noGoalsYet}</p>
          </div>
        ) : (
          filteredGoals.map((g) => (
            <GoalCard
              key={g.id}
              id={g.id}
              title={g.title}
              categoryName={t('category.' + g.categoryId, g.categoryName)}
              colorHex={g.categoryColor}
              targetValue={g.targetValue}
              currentValue={g.currentValue}
              unit={g.unit}
              status={g.status}
              progressSource={g.progressSource}
              deadlineDate={g.deadlineDate}
              onRefresh={loadData}
            />
          ))
        )}
      </div>

      {/* Create Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <form
            onSubmit={handleCreateGoal}
            className="w-full max-w-md bg-surface border border-border-subtle rounded-2xl p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-text-main">{t.goals.newGoal}</h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg hover:bg-elevated text-text-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-text-muted">{t.common.title}</label>
              <input
                type="text"
                required
                placeholder={t.common.titlePlaceholder}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm focus:outline-none focus:ring-1 focus:ring-accent"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-text-muted">{t.focus.categoryLabel}</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm focus:outline-none focus:ring-1 focus:ring-accent"
              >
                {allCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {t('category.' + c.id, c.name)}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-text-muted">{t.habits.target}</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={targetValue}
                  onChange={(e) => setTargetValue(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm focus:outline-none focus:ring-1 focus:ring-accent"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-text-muted">{t.common.unit}</label>
                <input
                  type="text"
                  required
                  placeholder={t.common.unitPlaceholder}
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm focus:outline-none focus:ring-1 focus:ring-accent"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-text-muted">
                {t.goals.deadline} ({t.common.optional})
              </label>
              <input
                type="date"
                value={deadlineDate}
                onChange={(e) => setDeadlineDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm focus:outline-none focus:ring-1 focus:ring-accent"
              />
            </div>

            <div className="flex gap-2 justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 text-xs text-text-muted hover:bg-elevated rounded-lg"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !title.trim() || !targetValue}
                className="px-4 py-2 text-xs bg-accent text-white font-semibold rounded-lg hover:opacity-95 disabled:opacity-50"
              >
                {t.common.create}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
