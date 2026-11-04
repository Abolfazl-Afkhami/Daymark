// src/components/settings/CategoryManager.tsx
import React, { useState } from 'react';
import { Palette, Plus, AlertCircle, ShieldCheck } from 'lucide-react';
import { createCategoryAction } from '@/application/actions/settings-actions';
import { deleteCategoryAction } from '@/application/actions/delete-actions';
import { DeleteConfirmButton } from '@/components/ui/DeleteConfirmButton';
import { SYSTEM_CATEGORY_IDS } from '@/domain/category/constants';
import { useI18n } from '@/lib/i18n';

interface CategoryItem {
  id: string;
  name: string;
  colorHex: string;
}

const PRESET_COLORS = [
  '#3B82F6', '#10B981', '#8B5CF6', '#F59E0B',
  '#EC4899', '#06B6D4', '#EF4444', '#64748B',
];

export function CategoryManager({
  categories,
  onRefresh,
}: {
  categories: CategoryItem[];
  onRefresh?: () => void;
}) {
  const { t } = useI18n();
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [colorHex, setColorHex] = useState(PRESET_COLORS[0]!);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleDelete = async (id: string) => {
    setError(null);
    const res = await deleteCategoryAction(id);
    if (res && !res.success && res.error) {
      setError(res.error);
    } else {
      onRefresh?.();
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    setError(null);

    const res = await createCategoryAction(name.trim(), colorHex);
    setIsSubmitting(false);

    if (res && !res.success && res.error) {
      setError(res.error);
    } else {
      setName('');
      onRefresh?.();
    }
  };

  return (
    <div className="bg-surface border border-border-subtle rounded-xl p-5 shadow-xs space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-text-main flex items-center gap-2">
          <Palette className="w-4 h-4 text-accent" />
          <span>{t.settings.categoriesTitle}</span>
        </h2>
        <span className="text-xs text-text-muted">{categories.length} {t.settings.categoriesCount}</span>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Add Category Form */}
      <form onSubmit={handleCreate} className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-canvas border border-border-subtle">
        <input
          type="text"
          placeholder={t.settings.addCategoryPlaceholder}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="flex-1 min-w-[160px] px-3 py-1.5 rounded-lg border border-border-subtle bg-surface text-xs focus:outline-none focus:ring-1 focus:ring-accent"
        />

        <div className="flex items-center gap-1.5">
          {PRESET_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColorHex(c)}
              className={`w-5 h-5 rounded-full transition-transform ${
                colorHex === c ? 'scale-125 ring-2 ring-accent' : 'hover:scale-110'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>

        <button
          type="submit"
          disabled={isSubmitting || !name.trim()}
          className="px-3 py-1.5 rounded-lg bg-accent text-white font-medium text-xs hover:opacity-95 transition-opacity disabled:opacity-50 flex items-center gap-1"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t.settings.addCategoryBtn}</span>
        </button>
      </form>

      {/* Categories Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        {categories.map((c) => {
          const isSystem = SYSTEM_CATEGORY_IDS.has(c.id);
          const displayName = t('category.' + c.id, c.name);

          return (
            <div
              key={c.id}
              className="p-3 rounded-lg border border-border-subtle bg-surface flex items-center justify-between gap-2 shadow-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-3.5 h-3.5 rounded-full shrink-0"
                  style={{ backgroundColor: c.colorHex }}
                />
                <span className="text-xs font-semibold text-text-main truncate">{displayName}</span>
              </div>

              {isSystem ? (
                <span
                  className="p-1 text-text-muted/60"
                  title="System Default"
                >
                  <ShieldCheck className="w-4 h-4" />
                </span>
              ) : (
                <DeleteConfirmButton
                  itemLabel={displayName}
                  onDelete={() => handleDelete(c.id)}
                  confirmText={t.common.delete}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
