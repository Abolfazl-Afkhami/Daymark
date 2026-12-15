import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { preferencesService } from '@/application/services/preferences-service';
import type { PreferencesUpdateInput } from '@/application/services/preferences-service';
import type { AppPreferencesRow } from '@/infrastructure/db/schema';
import { getLogicalToday } from '@/domain/calendar/civil-date';
import { applyReducedMotion, applyThemeImmediately } from '@/lib/theme';
import type { ThemeMode } from '@/lib/theme';
import { useI18n } from '@/i18n';
import type { Locale } from '@/i18n';

export type AppView =
  | 'today'
  | 'focus'
  | 'vault'
  | 'habits'
  | 'goals'
  | 'projects'
  | 'analytics'
  | 'settings';

export type VaultTab = 'vault' | 'reviews' | 'practice' | 'exams';

interface AppContextValue {
  initialized: boolean;
  preferences: AppPreferencesRow;
  logicalToday: string;
  currentView: AppView;
  vaultTab: VaultTab;
  navigate: (view: AppView, opts?: { vaultTab?: VaultTab }) => void;
  setVaultTab: (tab: VaultTab) => void;
  updatePreferences: (patch: PreferencesUpdateInput) => Promise<void>;
  switchTheme: (theme: ThemeMode) => Promise<void>;
  switchLanguage: (locale: Locale) => Promise<void>;
  // Onboarding Guided Tour & Startup Modal state
  isTourOpen: boolean;
  startTour: () => void;
  finishTour: () => Promise<void>;
  showStartupModal: boolean;
  closeStartupModal: () => void;
  // Reactive data refresh signal
  dataRevision: number;
  bumpDataRevision: () => void;
}

const DEFAULT_PREFS: AppPreferencesRow = {
  id: 1,
  uiLocale: 'fa',
  calendarSystem: 'persian',
  numeralSystem: 'arabext',
  timeZone: 'Asia/Tehran',
  weekStartDay: 6,
  dayRolloverHour: 4,
  theme: 'dark',
  hijriOffset: 0,
  reducedMotion: 0,
  bringToFrontOnBreak: 1,
  onboardingCompleted: 0,
  showStartupQuote: 1,
  updatedAt: new Date().toISOString(),
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { setLocale } = useI18n();
  const [initialized, setInitialized] = useState(false);
  const [preferences, setPreferences] = useState<AppPreferencesRow>(DEFAULT_PREFS);
  const [currentView, setCurrentView] = useState<AppView>('today');
  const [vaultTab, setVaultTab] = useState<VaultTab>('vault');
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [showStartupModal, setShowStartupModal] = useState(false);
  const [dataRevision, setDataRevision] = useState(0);
  const [dayTick, setDayTick] = useState(() =>
    getLogicalToday(new Date(), DEFAULT_PREFS.timeZone, DEFAULT_PREFS.dayRolloverHour)
  );
  const bootCheckedRef = useRef(false);

  const bumpDataRevision = useCallback(() => {
    setDataRevision((v) => v + 1);
  }, []);

  const syncVisualPreferences = useCallback(
    (prefs: AppPreferencesRow) => {
      applyThemeImmediately(prefs.theme as ThemeMode);
      applyReducedMotion(Boolean(prefs.reducedMotion));
      setLocale(prefs.uiLocale as Locale);
    },
    [setLocale]
  );

  useEffect(() => {
    if (bootCheckedRef.current) return;
    bootCheckedRef.current = true;

    async function bootstrap() {
      try {
        const prefs = await preferencesService.getPreferences();
        setPreferences(prefs);
        syncVisualPreferences(prefs);

        // Mandatory Refinement #4:
        // First run -> auto-launch Guided Tour and strictly suppress StartupModal.
        // Subsequent runs -> never auto-launch Guided Tour; show StartupModal if enabled.
        if (prefs.onboardingCompleted === 0) {
          setIsTourOpen(true);
          setShowStartupModal(false);
        } else {
          setIsTourOpen(false);
          setShowStartupModal(Boolean(prefs.showStartupQuote));
        }
      } catch {
        syncVisualPreferences(DEFAULT_PREFS);
        setIsTourOpen(true);
        setShowStartupModal(false);
      } finally {
        setInitialized(true);
      }
    }

    void bootstrap();
  }, [syncVisualPreferences]);

  const navigate = useCallback((view: AppView, opts?: { vaultTab?: VaultTab }) => {
    setCurrentView(view);
    if (opts?.vaultTab) {
      setVaultTab(opts.vaultTab);
    }
  }, []);

  const updatePreferences = useCallback(
    async (patch: PreferencesUpdateInput) => {
      const updated = await preferencesService.updatePreferences(patch);
      setPreferences(updated);
      syncVisualPreferences(updated);
      bumpDataRevision();
    },
    [syncVisualPreferences, bumpDataRevision]
  );

  const switchTheme = useCallback(
    async (theme: ThemeMode) => {
      applyThemeImmediately(theme);
      setPreferences((prev) => ({ ...prev, theme }));
      try {
        await preferencesService.updatePreferences({ theme });
      } catch {
        // non-fatal
      }
    },
    []
  );

  const switchLanguage = useCallback(
    async (locale: Locale) => {
      setLocale(locale);
      setPreferences((prev) => ({ ...prev, uiLocale: locale }));
      try {
        await preferencesService.updatePreferences({ uiLocale: locale });
      } catch {
        // non-fatal
      }
    },
    [setLocale]
  );

  const startTour = useCallback(() => {
    setShowStartupModal(false);
    setCurrentView('today');
    setIsTourOpen(true);
  }, []);

  const finishTour = useCallback(async () => {
    setIsTourOpen(false);
    setPreferences((prev) => ({ ...prev, onboardingCompleted: 1 }));
    try {
      await preferencesService.markOnboardingCompleted(true);
    } catch {
      // ignore
    }
  }, []);

  const closeStartupModal = useCallback(() => {
    setShowStartupModal(false);
  }, []);

  // Keep logicalToday fresh when the app stays open across the configured dayRolloverHour
  useEffect(() => {
    const refreshLogicalDay = () => {
      const next = getLogicalToday(new Date(), preferences.timeZone, preferences.dayRolloverHour);
      setDayTick((prev) => (prev === next ? prev : next));
    };
    refreshLogicalDay();
    const timer = window.setInterval(refreshLogicalDay, 60_000);
    return () => window.clearInterval(timer);
  }, [preferences.timeZone, preferences.dayRolloverHour]);

  // Follow OS light/dark changes automatically when theme === 'system'
  useEffect(() => {
    if (preferences.theme !== 'system' || typeof window === 'undefined' || !window.matchMedia) {
      return;
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyThemeImmediately('system');
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, [preferences.theme]);

  const logicalToday = useMemo(
    () => getLogicalToday(new Date(), preferences.timeZone, preferences.dayRolloverHour),
    [preferences.timeZone, preferences.dayRolloverHour, dayTick]
  );

  // Strictly enforce StartupModal suppression whenever onboarding is incomplete or tour is active
  const effectiveStartupModal =
    showStartupModal && !isTourOpen && preferences.onboardingCompleted === 1;

  const value = useMemo<AppContextValue>(
    () => ({
      initialized,
      preferences,
      logicalToday,
      currentView,
      vaultTab,
      navigate,
      setVaultTab,
      updatePreferences,
      switchTheme,
      switchLanguage,
      isTourOpen,
      startTour,
      finishTour,
      showStartupModal: effectiveStartupModal,
      closeStartupModal,
      dataRevision,
      bumpDataRevision,
    }),
    [
      initialized,
      preferences,
      logicalToday,
      currentView,
      vaultTab,
      navigate,
      updatePreferences,
      switchTheme,
      switchLanguage,
      isTourOpen,
      startTour,
      finishTour,
      effectiveStartupModal,
      closeStartupModal,
      dataRevision,
      bumpDataRevision,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
