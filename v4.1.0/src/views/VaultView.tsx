import React, { useEffect, useState } from 'react';
import { Award, BookOpen, Brain, CheckSquare } from 'lucide-react';
import { daymarkRepository } from '@/infrastructure/repositories/daymark-repository';
import type { CategoryRow } from '@/infrastructure/db/schema';
import { useApp } from '@/application/stores/AppContext';
import type { VaultTab } from '@/application/stores/AppContext';
import { useI18n } from '@/i18n';
import { KnowledgeNotesTab } from '@/components/vault/KnowledgeNotesTab';
import { SpacedRepetitionDeck } from '@/components/vault/SpacedRepetitionDeck';
import { ExamAndPracticeManager } from '@/components/vault/ExamAndPracticeManager';
import { cn } from '@/lib/cn';

export function VaultView() {
  const { vaultTab, setVaultTab, dataRevision } = useApp();
  const { t } = useI18n();
  const [categories, setCategories] = useState<CategoryRow[]>([]);

  useEffect(() => {
    void daymarkRepository
      .listCategories()
      .then(setCategories)
      .catch(() => {});
  }, [dataRevision]);

  const tabs: Array<{
    id: VaultTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'vault', label: t.vault.tabNotes, icon: BookOpen },
    { id: 'reviews', label: t.vault.tabReviews, icon: Brain },
    { id: 'exams', label: t.vault.tabExams, icon: Award },
    { id: 'practice', label: t.vault.tabPractice, icon: CheckSquare },
  ];

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-text-main tracking-tight">
            {t.vault.title}
          </h2>
          <p className="text-xs text-text-muted mt-1">{t.vault.subtitle}</p>
        </div>

        {/* Vault Tabs */}
        <div
          data-tour="vault-tabs"
          className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-surface border border-border-subtle w-fit"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = vaultTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setVaultTab(tab.id)}
                className={cn(
                  'flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all',
                  active
                    ? 'bg-accent text-white shadow-xs'
                    : 'text-text-muted hover:text-text-main hover:bg-elevated/70'
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {vaultTab === 'vault' && <KnowledgeNotesTab categories={categories} />}
      {vaultTab === 'reviews' && <SpacedRepetitionDeck categories={categories} />}
      {vaultTab === 'exams' && <ExamAndPracticeManager subView="exams" categories={categories} />}
      {vaultTab === 'practice' && (
        <ExamAndPracticeManager subView="practice" categories={categories} />
      )}
    </div>
  );
}
