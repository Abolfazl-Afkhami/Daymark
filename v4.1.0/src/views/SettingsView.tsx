import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  Compass,
  Database,
  Download,
  ExternalLink,
  FileJson,
  FileSpreadsheet,
  FolderPlus,
  Globe,
  Lock,
  Monitor,
  Moon,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Sun,
  Table2,
  Upload,
} from 'lucide-react';
import { preferencesService } from '@/application/services/preferences-service';
import { backupService } from '@/application/services/backup-service';
import type { BackupExportFormat } from '@/application/services/backup-service';
import type { CategoryRow, ExamInstituteRow } from '@/infrastructure/db/schema';
import { isSystemCategory } from '@/domain/category/constants';
import { formatDigits, getWeekdayFullNames } from '@/domain/calendar/format-date';
import type { CalendarSystem } from '@/domain/calendar/format-date';
import { openExternalUrl } from '@/infrastructure/platform/tauri-bridge';
import { useApp } from '@/application/stores/AppContext';
import { useToast } from '@/application/stores/ToastContext';
import { LANGUAGE_OPTIONS, useI18n } from '@/i18n';
import type { Locale } from '@/i18n';
import type { ThemeMode } from '@/lib/theme';
import { Select } from '@/components/ui/Select';
import { Switch } from '@/components/ui/Switch';
import { ConfirmDialog } from '@/components/ui/Dialog';
import { Tooltip } from '@/components/ui/Tooltip';
import { DeleteConfirmButton } from '@/components/ui/DeleteConfirmButton';
import { cn } from '@/lib/cn';

const SWATCH_COLORS = [
  '#2563EB',
  '#7C3AED',
  '#059669',
  '#D97706',
  '#E11D48',
  '#0891B2',
  '#4F46E5',
  '#EA580C',
] as const;

export function SettingsView() {
  const {
    preferences,
    updatePreferences,
    switchTheme,
    startTour,
    dataRevision,
    bumpDataRevision,
  } = useApp();
  const { t, locale } = useI18n();
  const toast = useToast();

  // Local draft of general preferences
  const [uiLocale, setUiLocale] = useState<Locale>(preferences.uiLocale as Locale);
  const [calendarSystem, setCalendarSystem] = useState<CalendarSystem>(
    preferences.calendarSystem as CalendarSystem
  );
  const [weekStartDay, setWeekStartDay] = useState<number>(preferences.weekStartDay);
  const [dayRolloverHour, setDayRolloverHour] = useState<number>(preferences.dayRolloverHour);
  const [hijriOffset, setHijriOffset] = useState<number>(preferences.hijriOffset);
  const [reducedMotion, setReducedMotion] = useState<boolean>(Boolean(preferences.reducedMotion));
  const [bringToFront, setBringToFront] = useState<boolean>(
    Boolean(preferences.bringToFrontOnBreak)
  );
  const [showStartupQuote, setShowStartupQuote] = useState<boolean>(
    Boolean(preferences.showStartupQuote)
  );
  const [savingPrefs, setSavingPrefs] = useState(false);

  // Categories
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState<string>(SWATCH_COLORS[0]);
  const [addingCat, setAddingCat] = useState(false);

  // Exam Institutes
  const [institutes, setInstitutes] = useState<ExamInstituteRow[]>([]);
  const [ceilingDrafts, setCeilingDrafts] = useState<Record<string, string>>({});
  const [newInstName, setNewInstName] = useState('');
  const [newInstCeiling, setNewInstCeiling] = useState('10000');

  // Backup / Restore
  const [busyExport, setBusyExport] = useState<BackupExportFormat | null>(null);
  const [restoreConfirmOpen, setRestoreConfirmOpen] = useState(false);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    setUiLocale(preferences.uiLocale as Locale);
    setCalendarSystem(preferences.calendarSystem as CalendarSystem);
    setWeekStartDay(preferences.weekStartDay);
    setDayRolloverHour(preferences.dayRolloverHour);
    setHijriOffset(preferences.hijriOffset);
    setReducedMotion(Boolean(preferences.reducedMotion));
    setBringToFront(Boolean(preferences.bringToFrontOnBreak));
    setShowStartupQuote(Boolean(preferences.showStartupQuote));
  }, [preferences]);

  const loadMetadata = useCallback(async () => {
    try {
      const [cats, insts] = await Promise.all([
        preferencesService.listCategories(),
        preferencesService.listExamInstitutes(),
      ]);
      setCategories(cats);
      setInstitutes(insts);
      const drafts: Record<string, string> = {};
      for (const inst of insts) {
        drafts[inst.id] = String(inst.ceilingTaraz);
      }
      setCeilingDrafts(drafts);
    } catch (err) {
      toast.error(err);
    }
  }, [toast]);

  useEffect(() => {
    void loadMetadata();
  }, [loadMetadata, dataRevision]);

  const languageOptions = useMemo(
    () =>
      LANGUAGE_OPTIONS.map((opt) => ({
        value: opt.code,
        label: opt.nativeLabel,
        badge: opt.badge,
        icon: <Globe className="w-3.5 h-3.5" />,
      })),
    []
  );

  const calendarOptions = useMemo(
    () => [
      { value: 'persian', label: t.calendar.persian },
      { value: 'gregorian', label: t.calendar.gregorian },
      { value: 'hijri', label: t.calendar.hijri },
    ],
    [t.calendar]
  );

  const weekStartOptions = useMemo(() => {
    const names = getWeekdayFullNames(locale);
    return names.map((label, idx) => ({
      value: String(idx),
      label,
    }));
  }, [locale]);

  const rolloverOptions = useMemo(
    () =>
      [0, 1, 2, 3, 4, 5, 6].map((h) => ({
        value: String(h),
        label: formatDigits(`${String(h).padStart(2, '0')}:00`, locale),
      })),
    [locale]
  );

  const rolloverHourLabel = useMemo(
    () =>
      t.settings.dayRolloverHourLabel
        .replace('{hour}:00', formatDigits(`${dayRolloverHour}:00`, locale))
        .replace('{hour}', formatDigits(dayRolloverHour, locale)),
    [t.settings.dayRolloverHourLabel, dayRolloverHour, locale]
  );

  const hijriOffsetOptions = useMemo(
    () =>
      [-2, -1, 0, 1, 2].map((off) => ({
        value: String(off),
        label: off > 0 ? `+${formatDigits(off, locale)}` : formatDigits(off, locale),
      })),
    [locale]
  );

  const themeCards: Array<{
    id: ThemeMode;
    title: string;
    desc: string;
    badge: string;
    icon: React.ComponentType<{ className?: string }>;
    previewClass: string;
  }> = [
    {
      id: 'system',
      title: t.theme.system,
      desc: t.theme.systemDesc,
      badge: t.theme.systemBadge,
      icon: Monitor,
      previewClass: 'from-slate-200 via-slate-500 to-slate-900',
    },
    {
      id: 'light',
      title: t.theme.light,
      desc: t.theme.lightDesc,
      badge: t.theme.lightBadge,
      icon: Sun,
      previewClass: 'from-white via-slate-100 to-blue-100',
    },
    {
      id: 'dark',
      title: t.theme.dark,
      desc: t.theme.darkDesc,
      badge: t.theme.darkBadge,
      icon: Moon,
      previewClass: 'from-slate-900 via-slate-800 to-indigo-950',
    },
    {
      id: 'sepia',
      title: t.theme.sepia,
      desc: t.theme.sepiaDesc,
      badge: t.theme.sepiaBadge,
      icon: BookOpen,
      previewClass: 'from-amber-50 via-amber-100 to-orange-100',
    },
    {
      id: 'oled',
      title: t.theme.oled,
      desc: t.theme.oledDesc,
      badge: t.theme.oledBadge,
      icon: Sparkles,
      previewClass: 'from-black via-zinc-950 to-blue-950',
    },
  ];

  const handleSaveGeneral = async () => {
    setSavingPrefs(true);
    try {
      await updatePreferences({
        uiLocale,
        calendarSystem,
        weekStartDay,
        dayRolloverHour,
        hijriOffset,
        reducedMotion: reducedMotion ? 1 : 0,
        bringToFrontOnBreak: bringToFront ? 1 : 0,
        showStartupQuote: showStartupQuote ? 1 : 0,
      });
      toast.success(t.settings.settingsSaved);
    } catch (err) {
      toast.error(err);
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setAddingCat(true);
    try {
      await preferencesService.createCategory(newCatName.trim(), newCatColor);
      setNewCatName('');
      toast.success(t.common.success);
      bumpDataRevision();
    } catch (err) {
      toast.error(err);
    } finally {
      setAddingCat(false);
    }
  };

  const handleDeleteCategory = async (catId: string) => {
    try {
      await preferencesService.deleteCategory(catId);
      bumpDataRevision();
    } catch (err) {
      toast.error(err);
    }
  };

  const handleSaveCeiling = async (instId: string) => {
    const val = Number(ceilingDrafts[instId]);
    try {
      await preferencesService.updateInstituteCeiling(instId, val);
      toast.success(t.common.success);
      bumpDataRevision();
    } catch (err) {
      toast.error(err);
    }
  };

  const handleAddInstitute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInstName.trim()) return;
    try {
      await preferencesService.createCustomInstitute(
        newInstName.trim(),
        Number(newInstCeiling) || 10000
      );
      setNewInstName('');
      setNewInstCeiling('10000');
      toast.success(t.common.success);
      bumpDataRevision();
    } catch (err) {
      toast.error(err);
    }
  };

  const handleExport = async (format: BackupExportFormat) => {
    setBusyExport(format);
    try {
      const res = await backupService.exportBackup(format);
      if (res.cancelled) return;
      const hashNote = res.checksumSha256 ? ` (SHA-256: ${res.checksumSha256.slice(0, 12)}…)` : '';
      toast.success(`${t.common.success}${hashNote}`);
    } catch (err) {
      toast.error(err);
    } finally {
      setBusyExport(null);
    }
  };

  const handleConfirmRestore = async () => {
    setRestoring(true);
    try {
      const res = await backupService.restoreBackup();
      setRestoreConfirmOpen(false);
      if (res.cancelled) return;
      toast.success(t.settings.restoringData);
      if (res.reloadRequired) {
        window.setTimeout(() => window.location.reload(), 600);
      }
    } catch (err) {
      toast.error(err);
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <div>
        <h2 className="font-display text-2xl font-extrabold text-text-main tracking-tight">
          {t.settings.title}
        </h2>
        <p className="text-xs text-text-muted mt-1">{t.settings.subtitle}</p>
      </div>

      {/* 1. Theme Palette Selector */}
      <section className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-card space-y-4">
        <div>
          <h3 className="font-display font-bold text-sm text-text-main">{t.settings.themeTitle}</h3>
          <p className="text-xs text-text-muted mt-0.5">{t.settings.themeSubtitle}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {themeCards.map((card) => {
            const Icon = card.icon;
            const active = preferences.theme === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => void switchTheme(card.id)}
                className={cn(
                  'rounded-2xl border p-3.5 text-start transition-all space-y-2.5',
                  active
                    ? 'border-accent bg-accent-soft/50 ring-1 ring-accent/30 shadow-xs'
                    : 'border-border-subtle bg-canvas hover:border-border-strong'
                )}
              >
                <div
                  className={cn(
                    'h-10 rounded-xl bg-gradient-to-br border border-border-subtle/60 flex items-center justify-between px-2.5',
                    card.previewClass
                  )}
                >
                  <Icon className="w-4 h-4 text-white drop-shadow" />
                  {active && (
                    <span className="w-5 h-5 rounded-full bg-accent text-white flex items-center justify-center">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                </div>
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-display font-bold text-xs text-text-main">
                      {card.title}
                    </span>
                    <span className="text-[10px] font-semibold text-accent">{card.badge}</span>
                  </div>
                  <p className="text-[11px] text-text-muted mt-0.5 leading-snug line-clamp-2">
                    {card.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. General Localization, Calendar & Behavior Preferences */}
      <section className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-card space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display font-bold text-sm text-text-main">
            {t.settings.generalSettings}
          </h3>
          <button
            type="button"
            disabled={savingPrefs}
            onClick={() => void handleSaveGeneral()}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold shadow-xs transition-all disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{savingPrefs ? t.settings.saving : t.settings.saveSettings}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-text-muted">
              {t.settings.languageLabel}
            </label>
            <Select
              value={uiLocale}
              onValueChange={(v) => setUiLocale(v as Locale)}
              options={languageOptions}
              ariaLabel={t.settings.languageLabel}
              data-testid="settings-language-select"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-text-muted">
              {t.settings.calendarLabel}
            </label>
            <Select
              value={calendarSystem}
              onValueChange={(v) => setCalendarSystem(v as CalendarSystem)}
              options={calendarOptions}
              ariaLabel={t.settings.calendarLabel}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-text-muted">
              {t.settings.weekStartLabel}
            </label>
            <Select
              value={String(weekStartDay)}
              onValueChange={(v) => setWeekStartDay(Number(v))}
              options={weekStartOptions}
              ariaLabel={t.settings.weekStartLabel}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-text-muted">{rolloverHourLabel}</label>
            <Select
              value={String(dayRolloverHour)}
              onValueChange={(v) => setDayRolloverHour(Number(v))}
              options={rolloverOptions}
              ariaLabel={rolloverHourLabel}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-text-muted">
              {t.settings.hijriOffsetLabel}
            </label>
            <Select
              value={String(hijriOffset)}
              onValueChange={(v) => setHijriOffset(Number(v))}
              options={hijriOffsetOptions}
              ariaLabel={t.settings.hijriOffsetLabel}
            />
          </div>
        </div>

        {/* Toggle Switches */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-border-subtle">
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-canvas border border-border-subtle">
            <div className="min-w-0">
              <div className="text-xs font-bold text-text-main">
                {t.settings.reducedMotionLabel}
              </div>
              <div className="text-[11px] text-text-muted mt-0.5">
                {t.settings.reducedMotionDesc}
              </div>
            </div>
            <Switch
              checked={reducedMotion}
              onCheckedChange={setReducedMotion}
              ariaLabel={t.settings.reducedMotionLabel}
            />
          </div>

          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-canvas border border-border-subtle">
            <div className="min-w-0">
              <div className="text-xs font-bold text-text-main">
                {t.settings.bringToFrontLabel}
              </div>
              <div className="text-[11px] text-text-muted mt-0.5">
                {t.settings.bringToFrontDesc}
              </div>
            </div>
            <Switch
              checked={bringToFront}
              onCheckedChange={setBringToFront}
              ariaLabel={t.settings.bringToFrontLabel}
            />
          </div>

          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-canvas border border-border-subtle">
            <div className="min-w-0">
              <div className="text-xs font-bold text-text-main">
                {t.settings.showStartupQuoteLabel}
              </div>
              <div className="text-[11px] text-text-muted mt-0.5">
                {t.settings.showStartupQuoteDesc}
              </div>
            </div>
            <Switch
              checked={showStartupQuote}
              onCheckedChange={setShowStartupQuote}
              ariaLabel={t.settings.showStartupQuoteLabel}
            />
          </div>
        </div>
      </section>

      {/* 3. Replay Interactive Guided Tour Card */}
      <section
        data-tour="settings-tour-replay"
        className="bg-surface border border-accent/30 rounded-2xl p-5 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-accent-soft text-accent shrink-0">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display font-bold text-sm text-text-main">
              {t.settings.replayTourTitle}
            </h3>
            <p className="text-xs text-text-muted mt-0.5 leading-relaxed">
              {t.settings.replayTourDesc}
            </p>
          </div>
        </div>

        <button
          type="button"
          data-testid="replay-tour-btn"
          onClick={startTour}
          className="px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold shadow-xs transition-all shrink-0 flex items-center justify-center gap-2"
        >
          <Compass className="w-4 h-4" />
          <span>{t.settings.replayTourBtn}</span>
        </button>
      </section>

      {/* 4. Life Areas / Categories Manager */}
      <section className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-card space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-sm text-text-main flex items-center gap-2">
            <FolderPlus className="w-4 h-4 text-accent" />
            <span>{t.settings.categoriesTitle}</span>
          </h3>
          <span className="text-xs font-mono text-text-muted">
            {formatDigits(categories.length, locale)} {t.settings.categoriesCount}
          </span>
        </div>

        <form onSubmit={(e) => void handleAddCategory(e)} className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder={t.settings.addCategoryPlaceholder}
            className="flex-1 min-w-[200px] h-10 px-3.5 rounded-xl bg-canvas border border-border-subtle text-xs text-text-main placeholder:text-text-muted focus:outline-none focus:border-accent"
          />
          <div className="flex items-center gap-1.5 bg-canvas px-2.5 py-1.5 rounded-xl border border-border-subtle">
            {SWATCH_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setNewCatColor(hex)}
                className={cn(
                  'w-5 h-5 rounded-full transition-transform',
                  newCatColor === hex ? 'scale-125 ring-2 ring-text-main' : 'hover:scale-110'
                )}
                style={{ backgroundColor: hex }}
                aria-label={hex}
              />
            ))}
          </div>
          <button
            type="submit"
            disabled={addingCat || !newCatName.trim()}
            className="h-10 px-4 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>{t.settings.addCategoryBtn}</span>
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-2.5">
          {categories.map((cat) => {
            const isSystem = isSystemCategory(cat.id);
            return (
              <div
                key={cat.id}
                className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-canvas border border-border-subtle"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: cat.colorHex }}
                  />
                  <span className="text-xs font-semibold text-text-main truncate">
                    {t(`category.${cat.id}`, cat.name)}
                  </span>
                </div>
                {isSystem ? (
                  <Tooltip content={t.settings.systemDefaultTooltip}>
                    <span className="p-1 text-text-muted">
                      <Lock className="w-3.5 h-3.5" />
                    </span>
                  </Tooltip>
                ) : (
                  <DeleteConfirmButton
                    onDelete={() => handleDeleteCategory(cat.id)}
                    itemLabel={cat.name}
                  />
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Exam Institute Ceilings Manager */}
      <section className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-card space-y-4">
        <div>
          <h3 className="font-display font-bold text-sm text-text-main flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-500" />
            <span>{t.settings.institutesTitle}</span>
          </h3>
          <p className="text-xs text-text-muted mt-0.5">{t.settings.institutesDesc}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
          {institutes.map((inst) => (
            <div
              key={inst.id}
              className="flex items-center justify-between gap-2 p-3 rounded-xl bg-canvas border border-border-subtle"
            >
              <span className="text-xs font-semibold text-text-main truncate flex-1">
                {inst.customName || (inst.nameKey ? t(inst.nameKey, inst.nameKey) : inst.id)}
              </span>
              <input
                type="number"
                min={100}
                max={100000}
                value={ceilingDrafts[inst.id] ?? String(inst.ceilingTaraz)}
                onChange={(e) =>
                  setCeilingDrafts((prev) => ({ ...prev, [inst.id]: e.target.value }))
                }
                className="w-24 h-8 px-2 rounded-lg bg-surface border border-border-subtle text-xs font-mono text-text-main text-center"
              />
              <button
                type="button"
                onClick={() => void handleSaveCeiling(inst.id)}
                className="h-8 px-2.5 rounded-lg bg-accent-soft text-accent hover:bg-accent hover:text-white text-[11px] font-bold transition-colors"
              >
                {t.common.save}
              </button>
              {!inst.isSystem && (
                <DeleteConfirmButton
                  onDelete={async () => {
                    await preferencesService.deleteCustomInstitute(inst.id);
                    bumpDataRevision();
                  }}
                  itemLabel={inst.customName || (inst.nameKey ? t(inst.nameKey, inst.nameKey) : inst.id)}
                />
              )}
            </div>
          ))}
        </div>

        <form onSubmit={(e) => void handleAddInstitute(e)} className="flex flex-wrap gap-2 pt-2">
          <input
            type="text"
            value={newInstName}
            onChange={(e) => setNewInstName(e.target.value)}
            placeholder={t.settings.addInstitutePlaceholder}
            className="flex-1 min-w-[180px] h-9 px-3 rounded-xl bg-canvas border border-border-subtle text-xs text-text-main placeholder:text-text-muted focus:outline-none focus:border-accent"
          />
          <input
            type="number"
            min={100}
            max={100000}
            value={newInstCeiling}
            onChange={(e) => setNewInstCeiling(e.target.value)}
            className="w-28 h-9 px-3 rounded-xl bg-canvas border border-border-subtle text-xs font-mono text-text-main"
          />
          <button
            type="submit"
            disabled={!newInstName.trim()}
            className="h-9 px-3.5 rounded-xl bg-elevated hover:bg-accent hover:text-white text-xs font-bold transition-colors disabled:opacity-50"
          >
            {t.common.add}
          </button>
        </form>
      </section>

      {/* 6. Backup & Restore */}
      <section className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-card space-y-4">
        <div>
          <h3 className="font-display font-bold text-sm text-text-main flex items-center gap-2">
            <Database className="w-4 h-4 text-accent" />
            <span>{t.settings.backupTitle}</span>
          </h3>
          <p className="text-xs text-text-muted mt-0.5">{t.settings.backupDesc}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <button
            type="button"
            disabled={busyExport !== null}
            onClick={() => void handleExport('db')}
            className="flex items-center justify-center gap-2 p-3 rounded-xl bg-canvas border border-border-subtle hover:border-accent hover:text-accent text-xs font-bold transition-colors disabled:opacity-50"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.settings.exportDbBtn}</span>
          </button>
          <button
            type="button"
            disabled={busyExport !== null}
            onClick={() => void handleExport('json')}
            className="flex items-center justify-center gap-2 p-3 rounded-xl bg-canvas border border-border-subtle hover:border-accent hover:text-accent text-xs font-bold transition-colors disabled:opacity-50"
          >
            <FileJson className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.settings.exportJsonBtn}</span>
          </button>
          <button
            type="button"
            disabled={busyExport !== null}
            onClick={() => void handleExport('csv')}
            className="flex items-center justify-center gap-2 p-3 rounded-xl bg-canvas border border-border-subtle hover:border-accent hover:text-accent text-xs font-bold transition-colors disabled:opacity-50"
          >
            <Table2 className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.settings.exportCsvBtn}</span>
          </button>
          <button
            type="button"
            disabled={busyExport !== null}
            onClick={() => void handleExport('xlsx')}
            className="flex items-center justify-center gap-2 p-3 rounded-xl bg-canvas border border-border-subtle hover:border-accent hover:text-accent text-xs font-bold transition-colors disabled:opacity-50"
          >
            <FileSpreadsheet className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.settings.exportXlsxBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => setRestoreConfirmOpen(true)}
            className="flex items-center justify-center gap-2 p-3 rounded-xl bg-status-missed/10 border border-status-missed/30 text-status-missed hover:bg-status-missed hover:text-white text-xs font-bold transition-colors"
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.settings.restoreBtn}</span>
          </button>
        </div>
      </section>

      {/* 7. Offline Privacy Guarantee & Developer Info */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-surface border border-emerald-500/25 rounded-2xl p-5 shadow-card space-y-2">
          <div className="flex items-center gap-2 text-emerald-500 font-display font-bold text-sm">
            <ShieldCheck className="w-4 h-4" />
            <span>{t.settings.privacyGuaranteeTitle}</span>
          </div>
          <p className="text-xs text-text-muted leading-relaxed">
            {t.settings.privacyGuaranteeDesc}
          </p>
        </div>

        <div className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-card flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-sm text-text-main">
                {t.settings.devCardTitle}
              </h3>
              <span className="px-2 py-0.5 rounded-md bg-accent-soft text-accent font-mono text-[11px] font-bold">
                v4.1.0
              </span>
            </div>
            <p className="text-xs text-text-muted mt-1 leading-relaxed">{t.settings.devCardDesc}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {[
              { label: t.settings.githubBtn, url: 'https://github.com/Abolfazl-Afkhami/' },
              { label: t.settings.telegramBtn, url: 'https://t.me/Afkhami_AI' },
              { label: t.settings.linkedinBtn, url: 'https://linkedin.com/in/abolfazl-afkhami' },
            ].map((link) => (
              <button
                key={link.label}
                type="button"
                onClick={() => void openExternalUrl(link.url)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-elevated hover:bg-accent-soft hover:text-accent text-xs font-semibold transition-colors"
              >
                <span>{link.label}</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Restore Confirmation Dialog (Zero window.confirm) */}
      <ConfirmDialog
        open={restoreConfirmOpen}
        onOpenChange={setRestoreConfirmOpen}
        title={t.settings.restoreConfirmTitle}
        message={t.settings.restoreConfirm}
        confirmLabel={t.common.confirm}
        cancelLabel={t.common.cancel}
        destructive
        busy={restoring}
        onConfirm={handleConfirmRestore}
      />
    </div>
  );
}
