import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  CheckCircle2,
  Flame,
  Pause,
  Play,
  Plus,
  Trophy,
} from 'lucide-react';
import { habitService } from '@/application/services/habit-service';
import type { EnrichedHabit } from '@/application/services/habit-service';
import { daymarkRepository } from '@/infrastructure/repositories/daymark-repository';
import type { CategoryRow, HabitScheduleVersionRow } from '@/infrastructure/db/schema';
import { useApp } from '@/application/stores/AppContext';
import { useToast } from '@/application/stores/ToastContext';
import { formatDigits, getWeekdayShortNames } from '@/domain/calendar/format-date';
import { useI18n } from '@/i18n';
import { Modal } from '@/components/ui/Dialog';
import { Select } from '@/components/ui/Select';
import { DeleteConfirmButton } from '@/components/ui/DeleteConfirmButton';
import { HabitCheckItem } from '@/components/habits/HabitCheckItem';
import { cn } from '@/lib/cn';

type HabitTab = 'ACTIVE' | 'PAUSED' | 'ARCHIVED';
type ScheduleType = HabitScheduleVersionRow['scheduleType'];

export function HabitsView() {
  const { dataRevision, bumpDataRevision } = useApp();
  const { t, locale } = useI18n();
  const toast = useToast();

  const [tab, setTab] = useState<HabitTab>('ACTIVE');
  const [habits, setHabits] = useState<EnrichedHabit[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Create form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('cat_academic');
  const [habitType, setHabitType] = useState<'BINARY' | 'QUANTITATIVE'>('BINARY');
  const [targetValue, setTargetValue] = useState('30');
  const [targetUnit, setTargetUnit] = useState('');
  const [scheduleType, setScheduleType] = useState<ScheduleType>('DAILY');
  const [weekdaysMask, setWeekdaysMask] = useState<number>(0b0111110);
  const [weeklyTargetCount, setWeeklyTargetCount] = useState('4');
  const [intervalDays, setIntervalDays] = useState('2');

  const loadData = useCallback(async () => {
    try {
      const [{ habits: list }, cats] = await Promise.all([
        habitService.listEnrichedHabits(),
        daymarkRepository.listCategories(),
      ]);
      setHabits(list);
      setCategories(cats);
      if (cats.length > 0 && !cats.some((c) => c.id === categoryId)) {
        setCategoryId(cats[0]!.id);
      }
    } catch (err) {
      toast.error(err);
    }
  }, [toast, categoryId]);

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

  const habitTypeOptions = useMemo(
    () => [
      { value: 'BINARY', label: t.habits.binary },
      { value: 'QUANTITATIVE', label: t.habits.quantitative },
    ],
    [t.habits]
  );

  const scheduleTypeOptions = useMemo(
    () => [
      { value: 'DAILY', label: t.common.daily },
      { value: 'WEEKDAYS', label: t.common.weekdays },
      { value: 'WEEKLY_TARGET', label: t.common.weeklyTarget },
      { value: 'INTERVAL', label: t.common.intervalDays },
    ],
    [t.common]
  );

  const weekdayLabels = useMemo(() => getWeekdayShortNames(locale), [locale]);

  const toggleWeekdayBit = (dayIndex: number) => {
    setWeekdaysMask((prev) => {
      const next = prev ^ (1 << dayIndex);
      return next === 0 ? prev : next; // keep at least 1 day selected
    });
  };

  const resetForm = () => {
    setName('');
    setDescription('');
    setHabitType('BINARY');
    setTargetValue('30');
    setTargetUnit('');
    setScheduleType('DAILY');
    setWeekdaysMask(0b0111110);
    setWeeklyTargetCount('4');
    setIntervalDays('2');
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await habitService.createHabit({
        name: name.trim(),
        description: description.trim() || null,
        categoryId,
        habitType,
        scheduleType,
        weekdaysMask: scheduleType === 'WEEKDAYS' ? weekdaysMask : null,
        weeklyTargetCount:
          scheduleType === 'WEEKLY_TARGET' ? Math.max(1, Math.min(7, Number(weeklyTargetCount) || 4)) : null,
        intervalDays:
          scheduleType === 'INTERVAL' ? Math.max(2, Math.min(90, Number(intervalDays) || 2)) : null,
        targetValue: habitType === 'QUANTITATIVE' ? Math.max(0.1, Number(targetValue) || 1) : null,
        targetUnit: habitType === 'QUANTITATIVE' ? targetUnit.trim() || null : null,
      });
      toast.success(t.common.success);
      resetForm();
      setCreateOpen(false);
      bumpDataRevision();
    } catch (err) {
      toast.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (habitId: string, nextStatus: 'ACTIVE' | 'PAUSED' | 'ARCHIVED') => {
    try {
      await habitService.setHabitStatus(habitId, nextStatus);
      bumpDataRevision();
    } catch (err) {
      toast.error(err);
    }
  };

  const handleDelete = async (habitId: string) => {
    try {
      await habitService.deleteHabit(habitId);
      bumpDataRevision();
    } catch (err) {
      toast.error(err);
    }
  };

  const scheduleSummary = (h: EnrichedHabit): string => {
    if (h.scheduleType === 'DAILY') return t.common.daily;
    if (h.scheduleType === 'WEEKLY_TARGET') {
      return t.common.timesPerWeek.replace('{n}', formatDigits(h.weeklyTargetCount ?? 4, locale));
    }
    if (h.scheduleType === 'INTERVAL') {
      return t.common.everyNDays.replace('{n}', formatDigits(h.intervalDays ?? 2, locale));
    }
    return t.common.weekdays;
  };

  const filteredHabits = habits.filter((h) => h.status === tab);

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div
        data-tour="habits-header"
        className="flex flex-wrap items-center justify-between gap-4"
      >
        <div>
          <h2 className="font-display text-2xl font-extrabold text-text-main tracking-tight">
            {t.habits.title}
          </h2>
          <p className="text-xs text-text-muted mt-1">{t.habits.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold shadow-xs transition-all active:scale-[0.98]"
        >
          <Plus className="w-4 h-4" />
          <span>{t.habits.newHabit}</span>
        </button>
      </div>

      {/* Status Filter Tabs */}
      <div className="inline-flex items-center p-1 rounded-xl bg-surface border border-border-subtle">
        {(
          [
            { id: 'ACTIVE', label: t.common.active },
            { id: 'PAUSED', label: t.common.paused },
            { id: 'ARCHIVED', label: t.common.archived },
          ] as const
        ).map((item) => {
          const count = habits.filter((h) => h.status === item.id).length;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                'flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors',
                tab === item.id
                  ? 'bg-accent text-white shadow-xs'
                  : 'text-text-muted hover:text-text-main'
              )}
            >
              <span>{item.label}</span>
              <span className="font-mono text-[10px] opacity-85">
                {formatDigits(count, locale)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Habits Grid */}
      {filteredHabits.length === 0 ? (
        <div className="bg-surface border border-dashed border-border-subtle rounded-2xl p-12 text-center space-y-3">
          <CheckCircle2 className="w-8 h-8 text-text-muted mx-auto opacity-50" />
          <p className="text-xs text-text-muted">{t.habits.noHabitsYet}</p>
          {tab === 'ACTIVE' && (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="px-4 py-2 rounded-xl bg-accent-soft text-accent hover:bg-accent hover:text-white text-xs font-bold transition-colors"
            >
              {t.habits.newHabit}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
          {filteredHabits.map((h) => (
            <div
              key={h.id}
              className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-card flex flex-col justify-between gap-3.5"
            >
              {tab === 'ACTIVE' ? (
                <HabitCheckItem habit={h} onRefresh={bumpDataRevision} />
              ) : (
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: h.categoryColor }}
                      />
                      <span className="font-display font-bold text-sm text-text-main truncate">
                        {h.name}
                      </span>
                    </div>
                    {h.description && (
                      <p className="text-xs text-text-muted mt-1 line-clamp-2">{h.description}</p>
                    )}
                  </div>
                </div>
              )}

              {/* Streak & Schedule Metadata Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border-subtle text-[11px]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-elevated text-text-muted font-semibold">
                    {scheduleSummary(h)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-amber-500 font-mono font-bold tabular-nums">
                    <Flame className="w-3 h-3" />
                    {t.habits.streakDays.replace('{n}', formatDigits(h.streak.currentStreak, locale))}
                  </span>
                  <span
                    className="inline-flex items-center gap-1 text-text-muted font-mono tabular-nums"
                    title={t.habits.longestStreakLabel}
                  >
                    <Trophy className="w-3 h-3 text-accent" />
                    {formatDigits(h.streak.longestStreak, locale)}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  {h.status === 'ACTIVE' && (
                    <button
                      type="button"
                      onClick={() => void handleStatusChange(h.id, 'PAUSED')}
                      title={t.habits.pauseHabit}
                      className="p-1.5 rounded-lg text-text-muted hover:text-status-partial hover:bg-status-partial/10 transition-colors"
                    >
                      <Pause className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {h.status === 'PAUSED' && (
                    <button
                      type="button"
                      onClick={() => void handleStatusChange(h.id, 'ACTIVE')}
                      title={t.habits.resumeHabit}
                      className="p-1.5 rounded-lg text-text-muted hover:text-status-complete hover:bg-status-complete/10 transition-colors"
                    >
                      <Play className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {h.status === 'ARCHIVED' ? (
                    <button
                      type="button"
                      onClick={() => void handleStatusChange(h.id, 'ACTIVE')}
                      title={t.common.unarchive}
                      className="p-1.5 rounded-lg text-text-muted hover:text-accent hover:bg-accent-soft transition-colors"
                    >
                      <ArchiveRestore className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleStatusChange(h.id, 'ARCHIVED')}
                      title={t.common.archive}
                      className="p-1.5 rounded-lg text-text-muted hover:text-text-main hover:bg-elevated transition-colors"
                    >
                      <Archive className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <DeleteConfirmButton
                    onDelete={() => handleDelete(h.id)}
                    onArchive={
                      h.status !== 'ARCHIVED'
                        ? () => handleStatusChange(h.id, 'ARCHIVED')
                        : undefined
                    }
                    itemLabel={h.name}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Habit Modal */}
      <Modal
        open={createOpen}
        onOpenChange={setCreateOpen}
        title={t.habits.newHabit}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={(e) => void handleCreate(e)} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-text-muted">{t.common.title}</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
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
                {t.habits.habitTypeLabel}
              </label>
              <Select
                value={habitType}
                onValueChange={(v) => setHabitType(v as 'BINARY' | 'QUANTITATIVE')}
                options={habitTypeOptions}
                ariaLabel={t.habits.habitTypeLabel}
              />
            </div>
          </div>

          {habitType === 'QUANTITATIVE' && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-muted">
                  {t.common.targetValue}
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={targetValue}
                  onChange={(e) => setTargetValue(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-canvas border border-border-subtle text-sm font-mono text-text-main focus:outline-none focus:border-accent"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-muted">{t.common.unit}</label>
                <input
                  type="text"
                  value={targetUnit}
                  onChange={(e) => setTargetUnit(e.target.value)}
                  placeholder={t.common.unitPlaceholder}
                  className="w-full h-10 px-3 rounded-xl bg-canvas border border-border-subtle text-xs text-text-main placeholder:text-text-muted focus:outline-none focus:border-accent"
                />
              </div>
            </div>
          )}

          {/* Schedule Type Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-text-muted">{t.habits.schedule}</label>
            <Select
              value={scheduleType}
              onValueChange={(v) => setScheduleType(v as ScheduleType)}
              options={scheduleTypeOptions}
              ariaLabel={t.habits.schedule}
            />
          </div>

          {/* Schedule Sub-Inputs */}
          {scheduleType === 'WEEKDAYS' && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-text-muted">
                {t.habits.selectWeekdays}
              </label>
              <div className="grid grid-cols-7 gap-1.5">
                {weekdayLabels.map((label, idx) => {
                  const selected = Boolean(weekdaysMask & (1 << idx));
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleWeekdayBit(idx)}
                      className={cn(
                        'h-9 rounded-xl text-[11px] font-bold border transition-all',
                        selected
                          ? 'bg-accent text-white border-accent shadow-xs'
                          : 'bg-canvas border-border-subtle text-text-muted hover:text-text-main'
                      )}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {scheduleType === 'WEEKLY_TARGET' && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-text-muted">
                {t.common.weeklyTarget} ({formatDigits('1–7', locale)})
              </label>
              <input
                type="number"
                min={1}
                max={7}
                value={weeklyTargetCount}
                onChange={(e) => setWeeklyTargetCount(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-canvas border border-border-subtle text-sm font-mono text-text-main focus:outline-none focus:border-accent"
              />
            </div>
          )}

          {scheduleType === 'INTERVAL' && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-text-muted">
                {t.common.intervalDays}
              </label>
              <input
                type="number"
                min={2}
                max={90}
                value={intervalDays}
                onChange={(e) => setIntervalDays(e.target.value)}
                placeholder={t.habits.intervalPlaceholder}
                className="w-full h-10 px-3 rounded-xl bg-canvas border border-border-subtle text-sm font-mono text-text-main focus:outline-none focus:border-accent"
              />
            </div>
          )}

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
              disabled={saving || !name.trim()}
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
