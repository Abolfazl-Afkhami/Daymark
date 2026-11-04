// src/views/SettingsView.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { db } from '@/db/client';
import { appPreferences, categories } from '@/db/schema';
import { updatePreferencesAction } from '@/application/actions/settings-actions';
import { Palette, Globe, ShieldCheck, Heart, Github, Send, Linkedin } from 'lucide-react';
import { ThemeSelector } from '@/components/settings/ThemeSelector';
import { BackupRestoreManager } from '@/components/settings/BackupRestoreManager';
import { CategoryManager } from '@/components/settings/CategoryManager';
import { useI18n } from '@/lib/i18n';
import { Locale } from '@/lib/i18n/types';
import { CalendarSystem } from '@/lib/calendar/format-date';

export function SettingsView({ onRefreshApp }: { onRefreshApp?: () => void }) {
  const { t, setLocale } = useI18n();
  const [loading, setLoading] = useState(true);
  const [categoriesList, setCategoriesList] = useState<any[]>([]);

  // Preferences Form State
  const [uiLocale, setUiLocale] = useState<Locale>('fa');
  const [calendarSystem, setCalendarSystem] = useState<CalendarSystem>('persian');
  const [hijriOffset, setHijriOffset] = useState<number>(0);
  const [dayRolloverHour, setDayRolloverHour] = useState<number>(4);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [bringToFrontOnBreak, setBringToFrontOnBreak] = useState<boolean>(true);
  const [theme, setTheme] = useState<any>('dark');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const prefs = (await db.query.appPreferences.findFirst()) || {
        uiLocale: 'fa',
        calendarSystem: 'persian',
        hijriOffset: 0,
        dayRolloverHour: 4,
        reducedMotion: 0,
        bringToFrontOnBreak: 1,
        theme: 'dark',
      };

      setUiLocale((prefs.uiLocale as Locale) || 'fa');
      setCalendarSystem((prefs.calendarSystem as CalendarSystem) || 'persian');
      setHijriOffset(prefs.hijriOffset ?? 0);
      setDayRolloverHour(prefs.dayRolloverHour ?? 4);
      setReducedMotion(Boolean(prefs.reducedMotion));
      setBringToFrontOnBreak(Boolean(prefs.bringToFrontOnBreak));
      setTheme(prefs.theme || 'dark');

      const cats = await db.select().from(categories).all();
      setCategoriesList(cats);
    } catch (err) {
      console.error('Failed to load settings:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);

    await updatePreferencesAction({
      uiLocale,
      calendarSystem,
      hijriOffset,
      dayRolloverHour,
      reducedMotion: reducedMotion ? 1 : 0,
      bringToFrontOnBreak: bringToFrontOnBreak ? 1 : 0,
      theme,
    });

    setLocale(uiLocale);
    setIsSaving(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
    onRefreshApp?.();
  };

  const handleOpenLink = async (url: string) => {
    try {
      const { openUrl } = await import('@tauri-apps/plugin-opener');
      await openUrl(url);
    } catch {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-xs text-text-muted">{t.common.loading}</div>;
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-text-main">{t.settings.title}</h2>
        <p className="text-xs text-text-muted mt-0.5">{t.settings.subtitle}</p>
      </div>

      {/* 1. Theme & Appearance */}
      <div className="bg-surface border border-border-subtle rounded-xl p-5 shadow-xs space-y-4">
        <div>
          <h3 className="text-sm font-bold text-text-main flex items-center gap-2">
            <Palette className="w-4 h-4 text-accent" />
            <span>{t.settings.themeTitle}</span>
          </h3>
          <p className="text-xs text-text-muted mt-0.5">{t.settings.themeSubtitle}</p>
        </div>
        <ThemeSelector currentTheme={theme} onThemeChange={(newTheme) => setTheme(newTheme)} />
      </div>

      {/* 2. Preferences Form */}
      <form
        onSubmit={handleSavePreferences}
        className="bg-surface border border-border-subtle rounded-xl p-5 shadow-xs space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-text-main flex items-center gap-2">
            <Globe className="w-4 h-4 text-accent" />
            <span>{t.settings.generalSettings}</span>
          </h3>
          {saveSuccess && (
            <span className="text-xs font-semibold text-emerald-500">
              {t.settings.settingsSaved}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Language */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-text-muted">{t.settings.languageLabel}</label>
            <select
              value={uiLocale}
              onChange={(e) => {
                const l = e.target.value as Locale;
                setUiLocale(l);
                setLocale(l);
              }}
              className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-xs focus:outline-none focus:ring-1 focus:ring-accent"
            >
              <option value="fa">فارسی (Persian)</option>
              <option value="en">English</option>
              <option value="ar">العربية (Arabic)</option>
              <option value="es">Español (Spanish)</option>
            </select>
          </div>

          {/* Calendar System */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-text-muted">{t.settings.calendarLabel}</label>
            <select
              value={calendarSystem}
              onChange={(e) => setCalendarSystem(e.target.value as CalendarSystem)}
              className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-xs focus:outline-none focus:ring-1 focus:ring-accent"
            >
              <option value="persian">{t.calendar.persian}</option>
              <option value="gregorian">{t.calendar.gregorian}</option>
              <option value="hijri">{t.calendar.hijri}</option>
            </select>
          </div>

          {/* Hijri Sighting Offset */}
          {calendarSystem === 'hijri' && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-text-muted">
                {t.calendar.hijriOffset.replace('{offset}', hijriOffset > 0 ? `+${hijriOffset}` : String(hijriOffset))}
              </label>
              <input
                type="range"
                min="-2"
                max="2"
                step="1"
                value={hijriOffset}
                onChange={(e) => setHijriOffset(Number(e.target.value))}
                className="w-full accent-accent cursor-pointer"
              />
            </div>
          )}

          {/* Day Rollover Hour */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-text-muted">
              {t.calendar.rolloverHour.replace('{hour}', String(dayRolloverHour))}
            </label>
            <input
              type="number"
              min="0"
              max="12"
              value={dayRolloverHour}
              onChange={(e) => setDayRolloverHour(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-xs focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>
        </div>

        {/* Toggles */}
        <div className="pt-2 border-t border-border-subtle grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex items-center gap-2.5 text-xs text-text-main cursor-pointer select-none">
            <input
              type="checkbox"
              checked={reducedMotion}
              onChange={(e) => setReducedMotion(e.target.checked)}
              className="rounded border-border-subtle text-accent focus:ring-accent"
            />
            <span>{t.settings.reducedMotionLabel}</span>
          </label>

          <label className="flex items-center gap-2.5 text-xs text-text-main cursor-pointer select-none">
            <input
              type="checkbox"
              checked={bringToFrontOnBreak}
              onChange={(e) => setBringToFrontOnBreak(e.target.checked)}
              className="rounded border-border-subtle text-accent focus:ring-accent"
            />
            <span>{t.settings.bringToFrontLabel}</span>
          </label>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isSaving}
            className="px-4 py-2 rounded-lg bg-accent text-white font-medium text-xs hover:opacity-95 shadow-xs transition-opacity disabled:opacity-50"
          >
            {isSaving ? t.settings.saving : t.settings.saveSettings}
          </button>
        </div>
      </form>

      {/* 3. Categories Management */}
      <CategoryManager categories={categoriesList} onRefresh={loadData} />

      {/* 4. Disaster Recovery & Backups */}
      <BackupRestoreManager onRefresh={loadData} />

      {/* 5. Privacy Guarantee & Developer Credentials */}
      <div className="bg-surface border border-border-subtle rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="font-bold text-sm text-text-main">
              {t.settings.privacyGuaranteeTitle}
            </h3>
            <p className="text-xs text-text-muted leading-relaxed">
              {t.settings.privacyGuaranteeDesc}
            </p>
          </div>
        </div>

        <div className="pt-3 border-t border-border-subtle flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-text-muted">
          <div className="flex items-center gap-1.5">
            <Heart className="w-4 h-4 text-red-500 fill-red-500" />
            <span>{t.settings.developedBy}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleOpenLink('https://github.com/Abolfazl-Afkhami')}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-elevated hover:bg-accent/15 text-text-main transition-colors"
            >
              <Github className="w-3.5 h-3.5" />
              <span>{t.settings.githubBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenLink('https://t.me/Afkhami_AI')}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-elevated hover:bg-accent/15 text-text-main transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{t.settings.telegramBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenLink('https://linkedin.com/in/abolfazl-afkhami')}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-elevated hover:bg-accent/15 text-text-main transition-colors"
            >
              <Linkedin className="w-3.5 h-3.5" />
              <span>{t.settings.linkedinBtn}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
