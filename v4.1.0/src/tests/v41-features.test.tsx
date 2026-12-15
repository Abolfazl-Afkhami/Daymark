import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { App } from '@/App';
import { en } from '@/i18n/locales/en';
import {
  createSeedMemoryDatabase,
  getBrowserDb,
  persistBrowserDb,
} from '@/infrastructure/repositories/browser-fallback';

describe('Daymark v4.1.0 UI Features (F11 Fullscreen, Visible Timer Circle & Rebuilt Analytics)', () => {
  beforeEach(() => {
    cleanup();
    window.localStorage.clear();
    const seed = createSeedMemoryDatabase();
    seed.appPreferences.uiLocale = 'en';
    seed.appPreferences.calendarSystem = 'gregorian';
    seed.appPreferences.numeralSystem = 'latn';
    seed.appPreferences.onboardingCompleted = 1;
    seed.appPreferences.showStartupQuote = 0;
    Object.assign(getBrowserDb(), seed);
    persistBrowserDb();
  });

  it('toggles fullscreen when F11 is pressed', async () => {
    const requestFsMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(document.documentElement, 'requestFullscreen', {
      configurable: true,
      value: requestFsMock,
    });

    render(<App />);
    await screen.findByTestId('header-fullscreen-btn');

    fireEvent.keyDown(window, { key: 'F11' });

    await waitFor(() => {
      expect(requestFsMock).toHaveBeenCalledTimes(1);
    });
  });

  it('renders a visible progress ring arc with valid CSS token while Smart Timer is running', async () => {
    render(<App />);
    const focusNavBtn = (await screen.findAllByRole('button', { name: en.nav.focus }))[0]!;
    fireEvent.click(focusNavBtn);

    const startBtn = await screen.findByRole('button', { name: en.focus.startFocus });
    fireEvent.click(startBtn);

    const arc = await screen.findByTestId('focus-timer-progress-arc');
    expect(arc).toBeInTheDocument();
    expect(arc.getAttribute('stroke')).toBe('var(--accent-primary)');
    expect(Number(arc.getAttribute('stroke-dashoffset'))).toBeLessThan(
      Number(arc.getAttribute('stroke-dasharray'))
    );
  });

  it('switches Analytics timeframes cleanly across presets and custom calendar date range', async () => {
    render(<App />);
    const analyticsNavBtn = (await screen.findAllByRole('button', { name: en.nav.analytics }))[0]!;
    fireEvent.click(analyticsNavBtn);

    const range30 = await screen.findByTestId('analytics-range-30d');
    fireEvent.click(range30);
    expect(range30.className).toContain('bg-accent');

    const rangeAll = screen.getByTestId('analytics-range-all');
    fireEvent.click(rangeAll);
    expect(rangeAll.className).toContain('bg-accent');

    // Open custom multi-calendar date range picker and apply "This Month"
    const customBtn = screen.getByTestId('analytics-range-custom');
    fireEvent.click(customBtn);
    const popover = await screen.findByTestId('analytics-date-range-popover');
    expect(popover).toBeInTheDocument();
    expect(document.querySelectorAll('input[type="date"]').length).toBe(0);

    fireEvent.click(screen.getByTestId('range-quick-this-month'));
    await waitFor(() => {
      expect(screen.getByTestId('analytics-range-custom').className).toContain('bg-accent');
      expect(screen.getByTestId('analytics-active-range-badge')).toBeInTheDocument();
    });
  });

  it('opens the Ctrl+K Command Palette centered vertically and renders the rebuilt Today Dashboard', async () => {
    render(<App />);
    const dashboard = await screen.findByTestId('today-dashboard');
    expect(dashboard).toBeInTheDocument();
    expect(dashboard.textContent).toContain(en.today.title);
    expect(dashboard.textContent).toContain(en.today.weeklyPulseTitle);

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });

    const backdrop = await screen.findByTestId('command-palette-backdrop');
    expect(backdrop.className).toContain('items-center');
    expect(backdrop.className).toContain('justify-center');
    expect(screen.getByTestId('command-palette-dialog')).toBeInTheDocument();
  });
});
