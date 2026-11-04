// src/components/settings/ThemeSelector.tsx
import React, { useState } from 'react';
import { applyThemeImmediately, ThemeMode } from '@/lib/theme';
import { updateThemeAction } from '@/application/actions/settings-actions';
import { Monitor, Sun, Moon, BookOpen, Sparkles, Check } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

export function ThemeSelector({
  currentTheme = 'dark',
  onThemeChange,
}: {
  currentTheme?: ThemeMode;
  onThemeChange?: (theme: ThemeMode) => void;
}) {
  const { t } = useI18n();
  const [selected, setSelected] = useState<ThemeMode>(currentTheme);

  const themeOptions = [
    {
      id: 'system' as ThemeMode,
      label: t.theme.system,
      sublabel: t.theme.systemDesc,
      badge: t.theme.systemBadge,
      icon: Monitor,
      previewBg: 'bg-gradient-to-r from-slate-200 to-slate-800',
      previewBorder: 'border-slate-400',
    },
    {
      id: 'light' as ThemeMode,
      label: t.theme.light,
      sublabel: t.theme.lightDesc,
      badge: t.theme.lightBadge,
      icon: Sun,
      previewBg: 'bg-white text-slate-900',
      previewBorder: 'border-slate-200',
    },
    {
      id: 'dark' as ThemeMode,
      label: t.theme.dark,
      sublabel: t.theme.darkDesc,
      badge: t.theme.darkBadge,
      icon: Moon,
      previewBg: 'bg-slate-900 text-slate-100',
      previewBorder: 'border-slate-700',
    },
    {
      id: 'sepia' as ThemeMode,
      label: t.theme.sepia,
      sublabel: t.theme.sepiaDesc,
      badge: t.theme.sepiaBadge,
      icon: BookOpen,
      previewBg: 'bg-[#F4ECD8] text-[#433422]',
      previewBorder: 'border-[#E2D5BA]',
    },
    {
      id: 'oled' as ThemeMode,
      label: t.theme.oled,
      sublabel: t.theme.oledDesc,
      badge: t.theme.oledBadge,
      icon: Sparkles,
      previewBg: 'bg-black text-white',
      previewBorder: 'border-zinc-800',
    },
  ];

  const handleSelect = (mode: ThemeMode) => {
    setSelected(mode);
    applyThemeImmediately(mode);
    updateThemeAction(mode).catch(() => {});
    onThemeChange?.(mode);
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {themeOptions.map((theme) => {
        const Icon = theme.icon;
        const isActive = selected === theme.id;

        return (
          <button
            key={theme.id}
            type="button"
            onClick={() => handleSelect(theme.id)}
            className={`p-3 rounded-xl border text-start transition-all relative flex flex-col justify-between h-24 ${
              isActive
                ? 'border-accent ring-2 ring-accent/20 bg-accent/5'
                : 'border-border-subtle bg-surface hover:border-accent/40'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Icon className={`w-4 h-4 ${isActive ? 'text-accent' : 'text-text-muted'}`} />
                <span className="text-xs font-bold text-text-main">{theme.label}</span>
              </div>
              {isActive && (
                <span className="w-5 h-5 rounded-full bg-accent text-white flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3 stroke-[3]" />
                </span>
              )}
            </div>

            <div className="flex items-center justify-between text-[11px] text-text-muted">
              <span className="truncate">{theme.sublabel}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-elevated font-semibold">
                {theme.badge}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
