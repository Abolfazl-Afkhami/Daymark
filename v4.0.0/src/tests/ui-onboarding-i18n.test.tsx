import { beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { App } from '@/App';
import { fa } from '@/i18n/locales/fa';
import { en } from '@/i18n/locales/en';
import { ar } from '@/i18n/locales/ar';
import { es } from '@/i18n/locales/es';

function collectLeafKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectLeafKeys(v as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

function getByPath(obj: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, key) => {
    if (acc && typeof acc === 'object' && key in acc) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

describe('4-Language i18n Completeness, Guided Tour Lifecycle & Zero Native Selects', () => {
  beforeEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  it('maintains 100% key parity with zero empty strings across fa, en, ar, and es', () => {
    const baseKeys = collectLeafKeys(en as unknown as Record<string, unknown>);
    const locales = [
      { code: 'fa', dict: fa },
      { code: 'en', dict: en },
      { code: 'ar', dict: ar },
      { code: 'es', dict: es },
    ];

    for (const { dict } of locales) {
      const keys = collectLeafKeys(dict as unknown as Record<string, unknown>);
      expect(keys).toEqual(baseKeys);
      for (const k of keys) {
        const val = getByPath(dict as unknown as Record<string, unknown>, k);
        expect(typeof val).toBe('string');
        expect((val as string).trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('auto-triggers Guided Tour on first run, suppresses StartupModal, switches all 4 languages, persists completion, and replays from Settings', async () => {
    const { unmount } = render(<App />);

    // 1. Clean first run opens Guided Tour automatically and suppresses StartupModal
    const tourDialog = await screen.findByTestId('guided-tour');
    expect(tourDialog).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: fa.startup.quoteTitle })).not.toBeInTheDocument();

    // Verify ZERO visible/native <select> dropdowns exist (only Radix's aria-hidden form-sync input may exist inside <form>)
    expect(document.querySelectorAll('select:not([aria-hidden="true"])').length).toBe(0);
    expect(document.querySelectorAll('button[role="combobox"]').length).toBeGreaterThan(0);

    // 2. Test live 4-language switching + RTL/LTR + script font attributes inside Guided Tour
    fireEvent.click(screen.getByTestId('tour-lang-en'));
    await waitFor(() => {
      expect(document.documentElement.lang).toBe('en');
      expect(document.documentElement.dir).toBe('ltr');
      expect(document.documentElement.getAttribute('data-script')).toBe('latin');
    });

    fireEvent.click(screen.getByTestId('tour-lang-ar'));
    await waitFor(() => {
      expect(document.documentElement.lang).toBe('ar');
      expect(document.documentElement.dir).toBe('rtl');
      expect(document.documentElement.getAttribute('data-script')).toBe('ar');
    });

    fireEvent.click(screen.getByTestId('tour-lang-es'));
    await waitFor(() => {
      expect(document.documentElement.lang).toBe('es');
      expect(document.documentElement.dir).toBe('ltr');
      expect(document.documentElement.getAttribute('data-script')).toBe('latin');
    });

    fireEvent.click(screen.getByTestId('tour-lang-en'));
    await waitFor(() => {
      expect(document.documentElement.lang).toBe('en');
    });

    // 3. Walk through all 10 steps to completion
    for (let i = 0; i < 10; i++) {
      fireEvent.click(screen.getByTestId('tour-next-btn'));
    }

    await waitFor(() => {
      expect(screen.queryByTestId('guided-tour')).not.toBeInTheDocument();
    });

    // 4. Subsequent mount MUST NOT auto-trigger Guided Tour
    unmount();
    render(<App />);

    // Startup quote modal appears on subsequent launch while Guided Tour stays hidden
    await waitFor(() => {
      expect(screen.queryByTestId('guided-tour')).not.toBeInTheDocument();
    });

    // Dismiss startup modal if visible
    const continueBtn = screen.queryByRole('button', { name: en.startup.continueApp });
    if (continueBtn) {
      fireEvent.click(continueBtn);
    }

    // 5. Verify Header has NO language switcher while retaining theme, Ctrl+K, and Settings
    const headerEl = document.querySelector('header');
    expect(headerEl).not.toBeNull();
    expect(headerEl?.querySelector(`[aria-label="${en.settings.languageLabel}"]`)).toBeNull();
    expect(headerEl?.querySelector(`[aria-label="${en.theme.quickToggle}"]`)).not.toBeNull();

    // 6. Navigate to Settings and verify interpolated rollover hour, full weekday name, and Replay Guided Tour
    const settingsBtn = screen.getAllByRole('button', { name: en.nav.settings })[0]!;
    fireEvent.click(settingsBtn);

    const replayBtn = await screen.findByTestId('replay-tour-btn');
    expect(document.querySelectorAll('select:not([aria-hidden="true"])').length).toBe(0);
    expect(document.querySelectorAll('button[role="combobox"]').length).toBeGreaterThan(0);

    // Zero raw {placeholder} or {{placeholder}} strings rendered in Settings
    expect(document.body.textContent).toContain('Day Rollover Hour (4:00 AM)');
    expect(document.body.textContent).not.toMatch(/\{\{?\w+\}?\}/);
    // Start of Week shows full weekday name (Saturday) rather than 2-letter abbreviation
    expect(document.body.textContent).toContain('Saturday');

    fireEvent.click(replayBtn);
    await waitFor(() => {
      expect(screen.getByTestId('guided-tour')).toBeInTheDocument();
    });
  });
});
