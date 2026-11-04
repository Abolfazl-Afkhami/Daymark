// src/views/HabitsView.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { db } from '@/db/client';
import { habits, categories, habitScheduleVersions } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { createHabitAction } from '@/application/actions/habit-actions';
import { HabitCard } from '@/components/habits/HabitCard';
import { Plus, CheckCircle2, Archive, ArrowRight, X } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

export function HabitsView() {
  const { t } = useI18n();
  const [loading, setLoading] = useState(true);
  const [allHabits, setAllHabits] = useState<any[]>([]);
  const [allCategories, setAllCategories] = useState<any[]>([]);
  const [tab, setTab] = useState<'ACTIVE' | 'ARCHIVED'>('ACTIVE');
  const [showModal, setShowModal] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [habitType, setHabitType] = useState<'BINARY' | 'QUANTITATIVE'>('BINARY');
  const [targetValue, setTargetValue] = useState('10');
  const [targetUnit, setTargetUnit] = useState('');
  const [scheduleType, setScheduleType] = useState('DAILY');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const cats = await db.select().from(categories).all();
      setAllCategories(cats);
      if (cats.length > 0 && !categoryId) {
        setCategoryId(cats[0]!.id);
      }

      const habs = await db
        .select({
          id: habits.id,
          name: habits.name,
          status: habits.status,
          habitType: habits.habitType,
          categoryId: habits.categoryId,
          categoryName: categories.name,
          categoryColor: categories.colorHex,
          scheduleType: habitScheduleVersions.scheduleType,
          targetValue: habitScheduleVersions.targetValue,
          targetUnit: habitScheduleVersions.targetUnit,
        })
        .from(habits)
        .innerJoin(categories, eq(habits.categoryId, categories.id))
        .leftJoin(habitScheduleVersions, eq(habits.id, habitScheduleVersions.habitId))
        .all();

      setAllHabits(habs);
    } catch (err) {
      console.error('Failed to load habits:', err);
    } finally {
      setLoading(false);
    }
  }, [categoryId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    const res = await createHabitAction({
      name: name.trim(),
      categoryId: categoryId || allCategories[0]?.id || '',
      habitType,
      targetValue: habitType === 'QUANTITATIVE' ? Number(targetValue) || null : null,
      targetUnit: habitType === 'QUANTITATIVE' ? targetUnit.trim() : null,
      scheduleType: scheduleType as any,
    });
    setIsSubmitting(false);

    if (res && res.success) {
      setShowModal(false);
      setName('');
      loadData();
    }
  };

  const filteredHabits = allHabits.filter((h) =>
    tab === 'ACTIVE' ? h.status === 'ACTIVE' : h.status === 'ARCHIVED'
  );

  if (loading) {
    return <div className="p-8 text-center text-xs text-text-muted">{t.common.loading}</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-text-main">
            {t.habits.title}
          </h2>
          <p className="text-xs text-text-muted mt-0.5">
            {t.habits.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex bg-elevated rounded-lg p-0.5 border border-border-subtle">
            <button
              type="button"
              onClick={() => setTab('ACTIVE')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                tab === 'ACTIVE' ? 'bg-surface text-text-main shadow-xs' : 'text-text-muted hover:text-text-main'
              }`}
            >
              {t.common.active} ({allHabits.filter((h) => h.status === 'ACTIVE').length})
            </button>
            <button
              type="button"
              onClick={() => setTab('ARCHIVED')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                tab === 'ARCHIVED' ? 'bg-surface text-text-main shadow-xs' : 'text-text-muted hover:text-text-main'
              }`}
            >
              {t.common.archived} ({allHabits.filter((h) => h.status === 'ARCHIVED').length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent text-white font-medium text-xs hover:opacity-95 shadow-xs transition-opacity"
          >
            <Plus className="w-4 h-4" />
            <span>{t.habits.newHabit}</span>
          </button>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredHabits.length === 0 ? (
          <div className="col-span-full text-center py-12 text-xs text-text-muted border border-dashed border-border-subtle rounded-xl space-y-2">
            <CheckCircle2 className="w-8 h-8 mx-auto opacity-30" />
            <p>{t.habits.noHabitsYet}</p>
          </div>
        ) : (
          filteredHabits.map((habit) => (
            <HabitCard
              key={habit.id}
              id={habit.id}
              name={habit.name}
              status={habit.status}
              habitType={habit.habitType}
              categoryName={t('category.' + habit.categoryId, habit.categoryName)}
              categoryColor={habit.categoryColor}
              scheduleType={habit.scheduleType}
              targetValue={habit.targetValue}
              targetUnit={habit.targetUnit}
              onRefresh={loadData}
            />
          ))
        )}
      </div>

      {/* Create Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <form
            onSubmit={handleCreateHabit}
            className="w-full max-w-md bg-surface border border-border-subtle rounded-2xl p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-text-main">{t.habits.newHabit}</h3>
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
                value={name}
                onChange={(e) => setName(e.target.value)}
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
                <label className="block text-xs font-semibold text-text-muted">{t.habits.schedule}</label>
                <select
                  value={habitType}
                  onChange={(e) => setHabitType(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-xs focus:outline-none focus:ring-1 focus:ring-accent"
                >
                  <option value="BINARY">{t.habits.binary}</option>
                  <option value="QUANTITATIVE">{t.habits.quantitative}</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-text-muted">{t.common.repeat}</label>
                <select
                  value={scheduleType}
                  onChange={(e) => setScheduleType(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-xs focus:outline-none focus:ring-1 focus:ring-accent"
                >
                  <option value="DAILY">{t.common.daily}</option>
                  <option value="WEEKDAYS">{t.common.weekdays}</option>
                </select>
              </div>
            </div>

            {habitType === 'QUANTITATIVE' && (
              <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-canvas border border-border-subtle">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-text-muted">{t.habits.target}</label>
                  <input
                    type="number"
                    min="1"
                    value={targetValue}
                    onChange={(e) => setTargetValue(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-border-subtle bg-surface text-xs focus:outline-none focus:ring-1 focus:ring-accent"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-text-muted">{t.common.unit}</label>
                  <input
                    type="text"
                    placeholder={t.common.unitPlaceholder}
                    value={targetUnit}
                    onChange={(e) => setTargetUnit(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-border-subtle bg-surface text-xs focus:outline-none focus:ring-1 focus:ring-accent"
                  />
                </div>
              </div>
            )}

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
                disabled={isSubmitting || !name.trim()}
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
