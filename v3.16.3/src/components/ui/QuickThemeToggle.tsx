// src/components/ui/QuickThemeToggle.tsx
import React, { useState, useEffect } from 'react';
import { applyThemeImmediately, ThemeMode } from '@/lib/theme';
import { updateThemeAction } from '@/application/actions/settings-actions';
import { Sun, Moon, Book, Sparkles } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

export function QuickThemeToggle() {
  const { t } = useI18n();
  const [currentMode, setCurrentMode] = useState<ThemeMode>('dark');
  const [shortcutLabel, setShortcutLabel] = useState<string>('Ctrl+K');

  const themeCycle: Array<{ mode: ThemeMode; label: string; icon: React.ReactNode }> = [
    { mode: 'light', label: t.theme.light, icon: <Sun className="w-4 h-4 text-amber-500" /> },
    { mode: 'dark', label: t.theme.dark, icon: <Moon className="w-4 h-4 text-blue-400" /> },
    { mode: 'sepia', label: t.theme.sepia, icon: <Book className="w-4 h-4 text-amber-700" /> },
    { mode: 'oled', label: t.theme.oled, icon: <Sparkles className="w-4 h-4 text-indigo-400" /> },
  ];

  useEffect(() => {
    const attr = document.documentElement.getAttribute('data-theme') as ThemeMode | null;
    if (attr) setCurrentMode(attr);

    if (typeof navigator !== 'undefined' && /Mac|iPod|iPhone|iPad/.test(navigator.platform)) {
      setShortcutLabel('⌘K');
    } else {
      setShortcutLabel('Ctrl+K');
    }
  }, []);

  const cycleNextTheme = () => {
    const idx = themeCycle.findIndex((tc) => tc.mode === currentMode);
    const next = themeCycle[(idx + 1) % themeCycle.length]!;
    setCurrentMode(next.mode);
    applyThemeImmediately(next.mode);
    updateThemeAction(next.mode).catch(() => {});
  };

  const openCommandPalette = () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }));
  };

  const activeObj = themeCycle.find((tc) => tc.mode === currentMode) ?? themeCycle[1]!;

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={cycleNextTheme}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-elevated hover:bg-accent/15 border border-border-subtle text-xs font-semibold text-text-main transition-colors"
        title={t.theme.quickToggle}
      >
        {activeObj.icon}
        <span className="hidden sm:inline">{activeObj.label}</span>
      </button>

      <button
        type="button"
        onClick={openCommandPalette}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-elevated hover:bg-accent/15 border border-border-subtle text-xs text-text-muted hover:text-text-main transition-colors"
        title={t.theme.commandPalette}
      >
        <span className="font-mono text-[11px] bg-canvas px-1.5 py-0.5 rounded border border-border-subtle">
          {shortcutLabel}
        </span>
      </button>
    </div>
  );
}
