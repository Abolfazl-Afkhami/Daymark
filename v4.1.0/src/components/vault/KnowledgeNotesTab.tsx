import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, Pin, PinOff, Plus, Search, Tag } from 'lucide-react';
import { vaultService } from '@/application/services/vault-service';
import type { ParsedKnowledgeNote } from '@/application/services/vault-service';
import type { CategoryRow } from '@/infrastructure/db/schema';
import { useApp } from '@/application/stores/AppContext';
import { useToast } from '@/application/stores/ToastContext';
import { formatDateBySystem } from '@/domain/calendar/format-date';
import type { CalendarSystem } from '@/domain/calendar/format-date';
import { useI18n } from '@/i18n';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Dialog';
import { DeleteConfirmButton } from '@/components/ui/DeleteConfirmButton';
import { cn } from '@/lib/cn';

interface KnowledgeNotesTabProps {
  categories: CategoryRow[];
}

export function KnowledgeNotesTab({ categories }: KnowledgeNotesTabProps) {
  const { preferences, logicalToday, dataRevision, bumpDataRevision } = useApp();
  const { t, locale } = useI18n();
  const toast = useToast();

  const [notes, setNotes] = useState<ParsedKnowledgeNote[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // New note fields
  const [title, setTitle] = useState('');
  const [areaId, setAreaId] = useState('cat_academic');
  const [language, setLanguage] = useState('markdown');
  const [content, setContent] = useState('');
  const [tagsText, setTagsText] = useState('');

  const loadNotes = useCallback(async () => {
    try {
      const rows = await vaultService.listNotes(searchQuery);
      setNotes(rows);
    } catch (err) {
      toast.error(err);
    }
  }, [searchQuery, toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadNotes();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadNotes, dataRevision]);

  const filterCatOptions = useMemo(
    () => [
      { value: '', label: t.vault.allCategories },
      ...categories.map((c) => ({
        value: c.id,
        label: t(`category.${c.id}`, c.name),
        colorDot: c.colorHex,
      })),
    ],
    [categories, t]
  );

  const noteCatOptions = useMemo(
    () =>
      categories.map((c) => ({
        value: c.id,
        label: t(`category.${c.id}`, c.name),
        colorDot: c.colorHex,
      })),
    [categories, t]
  );

  const formatOptions = useMemo(
    () => [
      { value: 'markdown', label: 'Markdown' },
      { value: 'math', label: 'Formula / Math' },
      { value: 'code', label: 'Code Snippet' },
      { value: 'plain', label: 'Plain Text' },
    ],
    []
  );

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const visibleNotes = useMemo(() => {
    if (!filterCat) return notes;
    return notes.filter((n) => n.areaId === filterCat);
  }, [notes, filterCat]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSaving(true);
    try {
      const tags = tagsText
        .split(/[,،]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      await vaultService.createNote({
        title: title.trim(),
        content: content.trim(),
        language,
        tags,
        areaId: areaId || null,
        civilDate: logicalToday,
      });
      setTitle('');
      setContent('');
      setTagsText('');
      setCreateOpen(false);
      toast.success(t.common.success);
      bumpDataRevision();
    } catch (err) {
      toast.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePin = async (note: ParsedKnowledgeNote) => {
    try {
      await vaultService.togglePinNote(note.id, note.isPinned);
      bumpDataRevision();
    } catch (err) {
      toast.error(err);
    }
  };

  const handleDelete = async (noteId: string) => {
    try {
      await vaultService.deleteNote(noteId);
      bumpDataRevision();
    } catch (err) {
      toast.error(err);
    }
  };

  const calSystem = preferences.calendarSystem as CalendarSystem;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-text-muted absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.vault.searchPlaceholder}
            className="w-full h-10 ps-10 pe-3.5 rounded-xl bg-surface border border-border-subtle text-xs text-text-main placeholder:text-text-muted focus:outline-none focus:border-accent"
          />
        </div>

        <div className="w-full sm:w-48">
          <Select
            value={filterCat}
            onValueChange={setFilterCat}
            options={filterCatOptions}
            ariaLabel={t.vault.allCategories}
          />
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="h-10 px-4 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition-all shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{t.vault.newNote}</span>
        </button>
      </div>

      {/* Notes Grid */}
      {visibleNotes.length === 0 ? (
        <div className="bg-surface border border-dashed border-border-subtle rounded-2xl p-12 text-center space-y-2">
          <BookOpen className="w-8 h-8 text-text-muted mx-auto opacity-50" />
          <p className="text-xs text-text-muted">
            {searchQuery.trim() ? t.vault.noNotesFound : t.vault.noNotesYet}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
          {visibleNotes.map((note) => {
            const cat = note.areaId ? catMap.get(note.areaId) : undefined;
            const dateStr = formatDateBySystem(
              note.civilDate,
              calSystem,
              locale,
              preferences.hijriOffset,
              'medium'
            );

            return (
              <article
                key={note.id}
                className={cn(
                  'bg-surface border rounded-2xl p-4 shadow-card flex flex-col justify-between gap-3 transition-colors',
                  note.isPinned ? 'border-accent/50 bg-accent-soft/15' : 'border-border-subtle'
                )}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-display font-bold text-sm text-text-main leading-snug">
                      {note.title}
                    </h4>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleTogglePin(note)}
                        title={note.isPinned ? t.vault.unpin : t.vault.pin}
                        className={cn(
                          'p-1.5 rounded-lg transition-colors',
                          note.isPinned
                            ? 'text-accent bg-accent-soft'
                            : 'text-text-muted hover:text-text-main hover:bg-elevated'
                        )}
                      >
                        {note.isPinned ? (
                          <PinOff className="w-3.5 h-3.5" />
                        ) : (
                          <Pin className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <DeleteConfirmButton
                        onDelete={() => handleDelete(note.id)}
                        itemLabel={note.title}
                      />
                    </div>
                  </div>

                  <p className="text-xs text-text-muted whitespace-pre-wrap leading-relaxed line-clamp-5">
                    {note.content}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-border-subtle text-[11px]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {cat && (
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-elevated text-text-main font-semibold">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: cat.colorHex }}
                        />
                        {t(`category.${cat.id}`, cat.name)}
                      </span>
                    )}
                    {note.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-accent-soft/60 text-accent font-medium"
                      >
                        <Tag className="w-2.5 h-2.5" />
                        {tag}
                      </span>
                    ))}
                  </div>
                  <span className="text-[10px] font-mono text-text-muted">{dateStr}</span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* New Note Modal */}
      <Modal
        open={createOpen}
        onOpenChange={setCreateOpen}
        title={t.vault.modalTitle}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={(e) => void handleCreate(e)} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-text-muted">{t.vault.noteTitleLabel}</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.vault.noteTitlePlaceholder}
              className="w-full h-10 px-3.5 rounded-xl bg-canvas border border-border-subtle text-sm text-text-main placeholder:text-text-muted focus:outline-none focus:border-accent"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-text-muted">
                {t.vault.noteCategoryLabel}
              </label>
              <Select
                value={areaId}
                onValueChange={setAreaId}
                options={noteCatOptions}
                ariaLabel={t.vault.noteCategoryLabel}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-text-muted">
                {t.vault.noteLanguageLabel}
              </label>
              <Select
                value={language}
                onValueChange={setLanguage}
                options={formatOptions}
                ariaLabel={t.vault.noteLanguageLabel}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-text-muted">
              {t.vault.noteContentLabel}
            </label>
            <textarea
              required
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={t.vault.noteContentPlaceholder}
              className="w-full p-3.5 rounded-xl bg-canvas border border-border-subtle text-xs text-text-main placeholder:text-text-muted focus:outline-none focus:border-accent resize-y"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-text-muted">{t.vault.noteTagsLabel}</label>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder={t.vault.noteTagsPlaceholder}
              className="w-full h-10 px-3.5 rounded-xl bg-canvas border border-border-subtle text-xs text-text-main placeholder:text-text-muted focus:outline-none focus:border-accent"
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
              disabled={saving || !title.trim() || !content.trim()}
              className="px-5 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold disabled:opacity-50"
            >
              {t.vault.saveNote}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
