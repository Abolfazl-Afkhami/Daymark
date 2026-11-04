// src/components/vault/SpacedRepetitionDeck.tsx
import React, { useState } from 'react';
import {
  createReviewItemAction,
  gradeReviewAction,
  deleteReviewAction,
} from '@/application/actions/vault-actions';
import { useI18n } from '@/lib/i18n';
import { BrainCircuit, Plus, Sparkles, CheckCircle2, Trash2 } from 'lucide-react';

export interface ReviewItem {
  id: string;
  title: string;
  area_id?: string | null;
  repetition_count: number;
  ease_factor: number;
  interval_days: number;
  next_review_date: string;
}

interface Props {
  reviews: ReviewItem[];
  todayCivilDate: string;
  onRefresh: () => void;
}

export function SpacedRepetitionDeck({ reviews, todayCivilDate, onRefresh }: Props) {
  const { t } = useI18n();
  const [newTitle, setNewTitle] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await createReviewItemAction({
        title: newTitle.trim(),
        todayCivilDate,
        areaId: 'cat_academic',
      });
      setNewTitle('');
      onRefresh();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGrade = async (id: string, quality: 1 | 3 | 5) => {
    await gradeReviewAction(id, quality, todayCivilDate);
    onRefresh();
  };

  const handleDelete = async (id: string) => {
    await deleteReviewAction(id);
    onRefresh();
  };

  return (
    <div className="bg-surface border border-border-subtle rounded-3xl p-6 shadow-sm space-y-5 overflow-hidden">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="p-2.5 rounded-2xl bg-accent/10 text-accent shrink-0 mt-0.5">
            <BrainCircuit className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-text-main leading-snug">
              {t('today.sm2DueTitle')}
            </h2>
            <p className="text-xs text-text-muted mt-1 leading-relaxed">
              {t('vault.subtitle')}
            </p>
          </div>
        </div>

        <span className="px-3 py-1 rounded-full bg-accent/15 text-accent border border-accent/30 text-xs font-bold whitespace-nowrap shrink-0 tabular-nums">
          {reviews.length} {t('common.active')}
        </span>
      </div>

      {/* Add New Review Topic Form */}
      <form onSubmit={handleAdd} className="flex items-center gap-2">
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder={t('common.titlePlaceholder')}
          className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-border-subtle bg-elevated text-xs text-text-main placeholder:text-text-muted focus:outline-none focus:border-accent"
        />
        <button
          type="submit"
          disabled={isSubmitting || !newTitle.trim()}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-accent text-white text-xs font-bold whitespace-nowrap shrink-0 hover:opacity-95 transition-opacity disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          <span>{t('common.add')}</span>
        </button>
      </form>

      {/* List of Due Reviews */}
      {reviews.length === 0 ? (
        <div className="p-8 rounded-2xl bg-elevated/30 border border-dashed border-border-subtle text-center text-xs text-text-muted flex flex-col items-center gap-2">
          <CheckCircle2 className="w-6 h-6 text-status-complete" />
          <span>{t('vault.noReviewsDue')}</span>
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-2xl bg-elevated/40 border border-border-subtle flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
            >
              <div className="flex flex-col gap-1">
                <span className="font-bold text-text-main text-sm">{item.title}</span>
                <div className="flex items-center gap-2 text-[10px] text-text-muted font-mono">
                  <span>{t('common.repeat')}: {item.repetition_count}</span>
                  <span>•</span>
                  <span>EF: {item.ease_factor}</span>
                  <span>•</span>
                  <span>{item.interval_days} {t('common.days')}</span>
                </div>
              </div>

              {/* SM-2 Grade Buttons */}
              <div className="flex items-center gap-2 self-end md:self-center">
                <button
                  type="button"
                  onClick={() => handleGrade(item.id, 1)}
                  className="px-2.5 py-1.5 rounded-lg bg-status-missed/10 hover:bg-status-missed/20 text-status-missed font-bold"
                  title="1"
                >
                  1
                </button>
                <button
                  type="button"
                  onClick={() => handleGrade(item.id, 3)}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 font-bold"
                  title="3"
                >
                  3
                </button>
                <button
                  type="button"
                  onClick={() => handleGrade(item.id, 5)}
                  className="px-2.5 py-1.5 rounded-lg bg-status-complete/10 hover:bg-status-complete/20 text-status-complete font-bold"
                  title="5"
                >
                  5
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="p-1.5 text-text-muted hover:text-status-missed"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
