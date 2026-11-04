import { useI18n } from '@/lib/i18n';
// src/components/vault/VaultClient.tsx
import React, { useState, useTransition } from 'react';
import { SpacedRepetitionDeck } from './SpacedRepetitionDeck';
import { ExamAndPracticeManager, MockExamItem } from './ExamAndPracticeManager';
import {
  addKnowledgeNoteAction,
  togglePinNoteAction,
  deleteKnowledgeNoteAction,
} from '@/application/actions/vault-actions';
import { DeleteConfirmButton } from '@/components/ui/DeleteConfirmButton';
import {
  BookOpen,
  BrainCircuit,
  BarChart2,
  Search,
  Plus,
  Pin,
  Tag,
  Clock,
  Sparkles,
} from 'lucide-react';
import { formatDateBySystem, CalendarSystem } from '@/lib/calendar/format-date';

export interface KnowledgeNoteRow {
  id: string;
  categoryId: string;
  title: string;
  content: string;
  tags?: string[] | null;
  isPinned: boolean;
  createdAt: string;
}

export interface CategoryItem {
  id: string;
  name: string;
  colorHex?: string;
}

interface VaultClientProps {
  initialTab?: 'vault' | 'reviews' | 'practice';
  initialNotes: KnowledgeNoteRow[];
  dueReviews: any[];
  allReviews: any[];
  practiceLogs: any[];
  mockExams?: MockExamItem[];
  questionGoals?: Array<{ id: string; title: string }>;
  categories: CategoryItem[];
  todayCivilDate: string;
  calendarSystem?: CalendarSystem;
  onRefresh?: () => void;
}

export function VaultClient({
  initialTab = 'vault',
  initialNotes,
  dueReviews,
  allReviews,
  practiceLogs,
  mockExams = [],
  questionGoals = [],
  categories,
  todayCivilDate,
  calendarSystem = 'persian',
  onRefresh,
}: VaultClientProps) {
  const { t, locale } = useI18n();
  const [activeTab, setActiveTab] = useState<'vault' | 'reviews' | 'practice'>(initialTab);
  const [notes, setNotes] = useState<KnowledgeNoteRow[]>(initialNotes);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [showAddModal, setShowAddModal] = useState(false);
  const [isPending, startTransition] = useTransition();

  // Add Note Form State
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newCategoryId, setNewCategoryId] = useState(categories[0]?.id || '');
  const [newTags, setNewTags] = useState('');

  const filteredNotes = notes.filter((n) => {
    const matchesCat = selectedCategory === 'ALL' || n.categoryId === selectedCategory;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      n.title.toLowerCase().includes(q) ||
      n.content.toLowerCase().includes(q) ||
      (n.tags && n.tags.some((t) => t.toLowerCase().includes(q)));
    return matchesCat && matchesSearch;
  });

  const sortedNotes = [...filteredNotes].sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const handleTogglePin = (noteId: string, currentPinned: boolean) => {
    startTransition(() => {
      void (async () => {
        await togglePinNoteAction(noteId, currentPinned ? 1 : 0);
        setNotes((prev) =>
          prev.map((n) => (n.id === noteId ? { ...n, isPinned: !currentPinned } : n))
        );
        onRefresh?.();
      })();
    });
  };

  const handleDeleteNote = async (noteId: string) => {
    await deleteKnowledgeNoteAction(noteId);
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
    onRefresh?.();
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;

    startTransition(() => {
      void (async () => {
        const tagsArray = newTags
          .split(/[,،]+/)
          .map((t) => t.trim())
          .filter(Boolean);

        const res = await addKnowledgeNoteAction({
          areaId: newCategoryId || categories[0]?.id || null,
          title: newTitle.trim(),
          content: newContent.trim(),
          tags: tagsArray,
          civilDate: todayCivilDate,
        });

        if (res && res.success) {
          setShowAddModal(false);
          setNewTitle('');
          setNewContent('');
          setNewTags('');
          onRefresh?.();
        }
      })();
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Navigation Tabs */}
      <div className="flex border-b border-border-subtle gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('vault')}
          className={`flex items-center gap-2 px-4 py-3 font-semibold text-sm border-b-2 transition-all ${
            activeTab === 'vault'
              ? 'border-accent text-accent'
              : 'border-transparent text-text-muted hover:text-text-main'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>{t('vault.knowledgeTab')}</span>
          <span className="text-xs px-1.5 py-0.5 rounded-full bg-elevated font-mono">
            {notes.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('reviews')}
          className={`flex items-center gap-2 px-4 py-3 font-semibold text-sm border-b-2 transition-all ${
            activeTab === 'reviews'
              ? 'border-accent text-accent'
              : 'border-transparent text-text-muted hover:text-text-main'
          }`}
        >
          <BrainCircuit className="w-4 h-4" />
          <span>{t('vault.leitnerTab')}</span>
          {dueReviews.length > 0 && (
            <span className="text-xs px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-500 font-bold font-mono">
              {dueReviews.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('practice')}
          className={`flex items-center gap-2 px-4 py-3 font-semibold text-sm border-b-2 transition-all ${
            activeTab === 'practice'
              ? 'border-accent text-accent'
              : 'border-transparent text-text-muted hover:text-text-main'
          }`}
        >
          <BarChart2 className="w-4 h-4" />
          <span>{t('vault.examTab')}</span>
        </button>
      </div>

      {/* Tab 1: Notes Vault */}
      {activeTab === 'vault' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 w-full sm:w-auto flex-1 max-w-md">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute start-3 top-3 text-text-muted" />
                <input
                  type="text"
                  placeholder={t('vault.searchPlaceholder')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full ps-9 pe-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm focus:outline-none focus:ring-1 focus:ring-accent"
                />
              </div>

              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-xs focus:outline-none focus:ring-1 focus:ring-accent shrink-0"
              >
                <option value="ALL">{t('vault.allCategories')}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-accent text-white font-medium text-xs hover:opacity-95 shadow-xs transition-opacity"
            >
              <Plus className="w-4 h-4" />
              <span>{t('vault.newNote')}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sortedNotes.length === 0 ? (
              <div className="col-span-full text-center py-12 text-text-muted text-xs border border-dashed border-border-subtle rounded-xl space-y-2">
                <Sparkles className="w-6 h-6 mx-auto opacity-40" />
                <p>{t('vault.noNotesFound')}</p>
              </div>
            ) : (
              sortedNotes.map((note) => {
                const cat = categories.find((c) => c.id === note.categoryId);
                return (
                  <div
                    key={note.id}
                    className={`p-4 rounded-xl border bg-surface flex flex-col justify-between transition-all ${
                      note.isPinned
                        ? 'border-accent/40 shadow-xs ring-1 ring-accent/20'
                        : 'border-border-subtle hover:border-accent/30'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: cat?.colorHex || '#3B82F6' }}
                          />
                          <h4 className="font-bold text-sm text-text-main truncate">
                            {note.title}
                          </h4>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleTogglePin(note.id, note.isPinned)}
                            className={`p-1 rounded transition-colors ${
                              note.isPinned
                                ? 'text-accent'
                                : 'text-text-muted hover:text-text-main hover:bg-elevated'
                            }`}
                            title={note.isPinned ? t('vault.unpin') : t('vault.pin')}
                          >
                            <Pin className="w-3.5 h-3.5" />
                          </button>
                          <DeleteConfirmButton
                            itemLabel={note.title}
                            onDelete={() => handleDeleteNote(note.id)}
                            confirmText={t('common.delete')}
                          />
                        </div>
                      </div>

                      <p className="text-xs text-text-muted mt-2 line-clamp-4 leading-relaxed whitespace-pre-wrap">
                        {note.content}
                      </p>
                    </div>

                    <div className="pt-3 mt-3 border-t border-border-subtle flex items-center justify-between text-[11px] text-text-muted">
                      <span>{cat ? t('category.' + cat.id, cat.name) : t('common.general')}</span>
                      {note.tags && note.tags.length > 0 && (
                        <div className="flex gap-1 overflow-hidden">
                          {note.tags.slice(0, 2).map((t, idx) => (
                            <span
                              key={idx}
                              className="px-1.5 py-0.5 rounded bg-elevated text-text-muted text-[10px]"
                            >
                              #{t}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Spaced Repetition Flashcards */}
      {activeTab === 'reviews' && (
        <SpacedRepetitionDeck
          reviews={allReviews}
          todayCivilDate={todayCivilDate}
          onRefresh={() => onRefresh?.()}
        />
      )}

      {/* Tab 3: Exams and Practice Logs */}
      {activeTab === 'practice' && (
        <ExamAndPracticeManager
          mockExams={mockExams}
          practiceLogs={practiceLogs}
          questionGoals={questionGoals}
          categories={categories}
          todayDate={todayCivilDate}
          onRefresh={() => onRefresh?.()}
        />
      )}

      {/* Add Note Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <form
            onSubmit={handleAddNote}
            className="w-full max-w-md bg-surface border border-border-subtle rounded-2xl p-5 shadow-2xl space-y-4"
          >
            <h3 className="font-bold text-base text-text-main">{t('vault.modalTitle')}</h3>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-text-muted">{t('vault.noteTitleLabel')}</label>
              <input
                type="text"
                required
                placeholder={t('vault.noteTitlePlaceholder')}
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm focus:outline-none focus:ring-1 focus:ring-accent"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-text-muted">{t('vault.noteCategoryLabel')}</label>
              <select
                value={newCategoryId}
                onChange={(e) => setNewCategoryId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm focus:outline-none focus:ring-1 focus:ring-accent"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-text-muted">{t('vault.noteContentLabel')}</label>
              <textarea
                required
                rows={4}
                placeholder={t('vault.noteContentPlaceholder')}
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm focus:outline-none focus:ring-1 focus:ring-accent resize-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-text-muted">{t('vault.noteTagsLabel')}</label>
              <input
                type="text"
                placeholder={t('vault.noteTagsPlaceholder')}
                value={newTags}
                onChange={(e) => setNewTags(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm focus:outline-none focus:ring-1 focus:ring-accent"
              />
            </div>

            <div className="flex gap-2 justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 text-xs text-text-muted hover:bg-elevated rounded-lg"
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                disabled={isPending || !newTitle.trim() || !newContent.trim()}
                className="px-4 py-2 text-xs bg-accent text-white font-semibold rounded-lg hover:opacity-95 disabled:opacity-50"
              >
                {t('vault.saveNote')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
