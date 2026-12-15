import { useEffect } from 'react';
import { I18nProvider, useI18n } from '@/i18n';
import { TooltipProvider } from '@/components/ui/Tooltip';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { ToastProvider } from '@/application/stores/ToastContext';
import { AppProvider, useApp } from '@/application/stores/AppContext';
import { FocusTimerProvider, useFocusTimer } from '@/application/stores/FocusTimerContext';
import { Sidebar } from '@/components/layout/Sidebar';
import { Header } from '@/components/layout/Header';
import { BottomNav } from '@/components/layout/BottomNav';
import { CommandPalette } from '@/components/layout/CommandPalette';
import { BreakProtocolModal } from '@/components/focus/BreakProtocolModal';
import { StartupModal } from '@/components/modals/StartupModal';
import { GuidedTour } from '@/components/onboarding/GuidedTour';
import { TodayView } from '@/views/TodayView';
import { FocusView } from '@/views/FocusView';
import { VaultView } from '@/views/VaultView';
import { HabitsView } from '@/views/HabitsView';
import { GoalsView } from '@/views/GoalsView';
import { ProjectsView } from '@/views/ProjectsView';
import { AnalyticsView } from '@/views/AnalyticsView';
import { SettingsView } from '@/views/SettingsView';
import { toggleFullscreen } from '@/infrastructure/platform/tauri-bridge';

function AppShell() {
  const { initialized, currentView, showStartupModal, closeStartupModal } = useApp();
  const { showBreakModal, breakMinutesForModal, finishBreakAndSave } = useFocusTimer();
  const { t } = useI18n();

  // Global F11 fullscreen toggle (Desktop Tauri native + Browser Fullscreen API fallback)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F11' && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey) {
        e.preventDefault();
        void toggleFullscreen().then((isFs) => {
          window.dispatchEvent(new CustomEvent('daymark:fullscreen-change', { detail: isFs }));
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!initialized) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-canvas text-text-main gap-4">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-blue-700 flex items-center justify-center text-white font-display font-extrabold text-xl shadow-lg animate-pulse">
          D
        </div>
        <p className="text-xs font-medium text-text-muted">{t.common.appLoading}</p>
      </div>
    );
  }

  const renderView = () => {
    switch (currentView) {
      case 'focus':
        return <FocusView />;
      case 'vault':
        return <VaultView />;
      case 'habits':
        return <HabitsView />;
      case 'goals':
        return <GoalsView />;
      case 'projects':
        return <ProjectsView />;
      case 'analytics':
        return <AnalyticsView />;
      case 'settings':
        return <SettingsView />;
      case 'today':
      default:
        return <TodayView />;
    }
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-canvas text-text-main">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <Header />

        <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 xl:px-10 2xl:px-12 pt-5 sm:pt-6 pb-20 md:pb-8">
          <div className="w-full max-w-[2200px] mx-auto">{renderView()}</div>
        </main>
      </div>

      <BottomNav />
      <CommandPalette />
      <BreakProtocolModal
        open={showBreakModal}
        plannedBreakMinutes={breakMinutesForModal}
        onComplete={finishBreakAndSave}
      />
      <GuidedTour />
      {showStartupModal && <StartupModal onClose={closeStartupModal} />}
    </div>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <I18nProvider>
        <TooltipProvider>
          <ToastProvider>
            <AppProvider>
              <FocusTimerProvider>
                <AppShell />
              </FocusTimerProvider>
            </AppProvider>
          </ToastProvider>
        </TooltipProvider>
      </I18nProvider>
    </ErrorBoundary>
  );
}

export default App;
