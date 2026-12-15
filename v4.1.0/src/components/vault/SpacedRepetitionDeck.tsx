import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Brain, CalendarClock, Plus, RotateCcw, Sparkles } from 'lucide-react';
import { vaultService } from '@/application/services/vault-service';
import type { CategoryRow, StudyReviewRow } from '@/infrastructure/db/schema';
import type { ReviewQuality } from '@/domain/study/study-engine';
import { useApp } from '@/application/stores/AppContext';
import { useToast } from '@/application/stores/ToastContext';
import { formatDateBySystem, formatDigits } from '@/domain/calendar/format-date';
import type { CalendarSystem } from '@/domain/calendar/format-date';
import { useI18n } from '@/i18n';
import { Select } from '@/components/ui/Select';
import { DeleteConfirmButton } from '@/components/ui/DeleteConfirmButton';
import { cn } from '@/lib/cn';

interface SpacedRepetitionDeckProps {
  categories: CategoryRow[];
}

export function SpacedRepetitionDeck({ categories }: SpacedRepetitionDeckProps) {
  const { preferences, logicalToday, dataRevision, bumpDataRevision } = useApp();
  const { t, locale } = useI18n();
  const toast = useToast();

  const [reviews, setReviews] = useState<StudyReviewRow[]>([]);
  const [filterMode, setFilterMode] = useState<'due' | 'all'>('due');
  const [newTitle, setNewTitle] = useState('');
  const [newAreaId, setNewAreaId] = useState('cat_academic');
  const [adding, setAdding] = useState(false);

  const loadReviews = useCallback(async () => {
    try {
      const rows = await vaultService.listReviews();
      setReviews(rows);
    } catch (err) {
      toast.error(err);
    }
  }, [toast]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews, dataRevision]);

  const categoryOptions = useMemo(
    () =>
      categories.map((c) => ({
        value: c.id,
        label: t(`category.${c.id}`, c.name),
        colorDot: c.colorHex,
      })),
    [categories, t]
  );

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const dueCount = reviews.filter((r) => r.nextReviewDate <= logicalToday).length;
  const visible =
    filterMode === 'due' ? reviews.filter((r) => r.nextReviewDate <= logicalToday) : reviews;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setAdding(true);
    try {
      await vaultService.createReview({
        title: newTitle.trim(),
        todayCivilDate: logicalToday,
        areaId: newAreaId || null,
      });
      setNewTitle('');
      toast.success(t.common.success);
      bumpDataRevision();
    } catch (err) {
      toast.error(err);
    } finally {
      setAdding(false);
    }
  };

  const handleGrade = async (reviewId: string, quality: ReviewQuality) => {
    try {
      await vaultService.gradeReview(reviewId, quality, logicalToday);
      bumpDataRevision();
    } catch (err) {
      toast.error(err);
    }
  };

  const handleDelete = async (reviewId: string) => {
    try {
      await vaultService.deleteReview(reviewId);
      bumpDataRevision();
    } catch (err) {
      toast.error(err);
    }
  };

  const calSystem = preferences.calendarSystem as CalendarSystem;

  return (
    <div className="space-y-5">
      {/* Add New SM-2 Card */}
      <form
        onSubmit={(e) => void handleAdd(e)}
        className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-card flex flex-col sm:flex-row gap-2.5"
      >
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder={t.vault.formulaOrConcept}
          className="flex-1 h-10 px-3.5 rounded-xl bg-canvas border border-border-subtle text-xs text-text-main placeholder:text-text-muted focus:outline-none focus:border-accent"
        />
        <div className="w-full sm:w-44">
          <Select
            value={newAreaId}
            onValueChange={setNewAreaId}
            options={categoryOptions}
            ariaLabel={t.focus.categoryLabel}
          />
        </div>
        <button
          type="submit"
          disabled={adding || !newTitle.trim()}
          className="h-10 px-4 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{t.common.add}</span>
        </button>
      </form>

      {/* Filter Bar */}
      <div className="inline-flex items-center p-1 rounded-xl bg-surface border border-border-subtle">
        <button
          type="button"
          onClick={() => setFilterMode('due')}
          className={cn(
            'px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors',
            filterMode === 'due'
              ? 'bg-accent text-white shadow-xs'
              : 'text-text-muted hover:text-text-main'
          )}
        >
          {t.vault.reviewDueOnly} ({formatDigits(dueCount, locale)})
        </button>
        <button
          type="button"
          onClick={() => setFilterMode('all')}
          className={cn(
            'px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors',
            filterMode === 'all'
              ? 'bg-accent text-white shadow-xs'
              : 'text-text-muted hover:text-text-main'
          )}
        >
          {t.vault.reviewAll} ({formatDigits(reviews.length, locale)})
        </button>
      </div>

      {/* Cards List */}
      {visible.length === 0 ? (
        <div className="bg-surface border border-dashed border-border-subtle rounded-2xl p-12 text-center space-y-2">
          <Brain className="w-8 h-8 text-emerald-500 mx-auto opacity-75" />
          <p className="text-xs text-text-muted">{t.vault.noReviewsDue}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
          {visible.map((card) => {
            const cat = card.areaId ? catMap.get(card.areaId) : undefined;
            const isDue = card.nextReviewDate <= logicalToday;
            const nextDateStr = formatDateBySystem(
              card.nextReviewDate,
              calSystem,
              locale,
              preferences.hijriOffset,
              'medium'
            );

            return (
              <div
                key={card.id}
                className={cn(
                  'bg-surface border rounded-2xl p-4 shadow-card flex flex-col justify-between gap-4',
                  isDue ? 'border-accent/40' : 'border-border-subtle'
                )}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-display font-bold text-sm text-text-main leading-snug">
                      {card.title}
                    </h4>
                    <DeleteConfirmButton
                      onDelete={() => handleDelete(card.id)}
                      itemLabel={card.title}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-text-muted">
                    {cat && (
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-elevated text-text-main font-semibold">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: cat.colorHex }}
                        />
                        {t(`category.${cat.id}`, cat.name)}
                      </span>
                    )}
                    <span className="font-mono tabular-nums px-2 py-0.5 rounded-md bg-canvas border border-border-subtle">
                      Rep: {formatDigits(card.repetitionCount, locale)} · EF:{' '}
                      {formatDigits(card.easeFactor.toFixed(2), locale)} ·{' '}
                      {formatDigits(card.intervalDays, locale)}d
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px] text-text-muted">
                    <CalendarClock className="w-3.5 h-3.5 text-accent" />
                    <span>
                      {t.vault.nextReview}:{' '}
                      <strong className="text-text-main font-mono">{nextDateStr}</strong>
                    </span>
                  </div>
                </div>

                {/* SM-2 Grading Buttons */}
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border-subtle">
                  <button
                    type="button"
                    onClick={() => void handleGrade(card.id, 1)}
                    className="flex items-center justify-center gap-1 py-2 rounded-xl bg-rose-500/12 text-rose-500 hover:bg-rose-500 hover:text-white text-[11px] font-bold transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{t.vault.gradeAgain}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleGrade(card.id, 3)}
                    className="py-2 rounded-xl bg-amber-500/12 text-amber-500 hover:bg-amber-500 hover:text-white text-[11px] font-bold transition-colors"
                  >
                    {t.vault.gradeHard}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleGrade(card.id, 5)}
                    className="flex items-center justify-center gap-1 py-2 rounded-xl bg-emerald-500/12 text-emerald-500 hover:bg-emerald-500 hover:text-white text-[11px] font-bold transition-colors"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>{t.vault.gradeEasy}</span>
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
