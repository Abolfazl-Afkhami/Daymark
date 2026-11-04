// src/App.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { db } from '@/db/client';
import { appPreferences } from '@/db/schema';
import { applyThemeImmediately } from '@/lib/theme';
import { useI18n } from '@/lib/i18n';
import { CalendarSystem } from '@/lib/calendar/format-date';

import { Sidebar } from '@/components/navigation/Sidebar';
import { Header } from '@/components/navigation/Header';
import { BottomNav } from '@/components/navigation/BottomNav';
import { CommandPalette } from '@/components/ui/CommandPalette';
import { StartupModal } from '@/components/modals/StartupModal';

import { TodayView } from '@/views/TodayView';
import { HabitsView } from '@/views/HabitsView';
import { FocusView } from '@/views/FocusView';
import { VaultView } from '@/views/VaultView';
import { GoalsView } from '@/views/GoalsView';
import { ProjectsView } from '@/views/ProjectsView';
import { AnalyticsView } from '@/views/AnalyticsView';
import { SettingsView } from '@/views/SettingsView';

export function App() {
  const { setLocale, t } = useI18n();
  const [currentView, setCurrentView] = useState<string>('today');
  const [calendarSystem, setCalendarSystem] = useState<CalendarSystem>('persian');
  const [hijriOffset, setHijriOffset] = useState<number>(0);
  const [showStartupModal, setShowStartupModal] = useState<boolean>(false);
  const [initialized, setInitialized] = useState<boolean>(false);

  const initApp = useCallback(async () => {
    try {
      const prefs = (await db.query.appPreferences.findFirst()) || {
        uiLocale: 'fa',
        calendarSystem: 'persian',
        hijriOffset: 0,
        theme: 'dark',
      };

      if (prefs.theme) {
        applyThemeImmediately(prefs.theme as any);
      }
      if (prefs.uiLocale) {
        setLocale(prefs.uiLocale as any);
      }
      if (prefs.calendarSystem) {
        setCalendarSystem(prefs.calendarSystem as CalendarSystem);
      }
      if (prefs.hijriOffset !== undefined && prefs.hijriOffset !== null) {
        setHijriOffset(prefs.hijriOffset);
      }

      // Always display startup discipline reflection modal on application launch
      setShowStartupModal(true);
    } catch (err) {
      console.error('App init error:', err);
    } finally {
      setInitialized(true);
    }
  }, [setLocale]);

  useEffect(() => {
    initApp();
  }, [initApp]);

  const handleCloseStartup = () => {
    setShowStartupModal(false);
  };

  const renderActiveView = () => {
    switch (currentView) {
      case 'today':
        return <TodayView onNavigate={(view) => setCurrentView(view)} />;
      case 'habits':
        return <HabitsView />;
      case 'focus':
        return <FocusView />;
      case 'vault':
        return <VaultView />;
      case 'goals':
        return <GoalsView />;
      case 'projects':
        return <ProjectsView />;
      case 'analytics':
        return <AnalyticsView />;
      case 'settings':
        return <SettingsView onRefreshApp={initApp} />;
      default:
        return <TodayView onNavigate={(view) => setCurrentView(view)} />;
    }
  };

  if (!initialized) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-canvas text-text-muted text-xs">
        {t('common.appLoading')}
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-canvas text-text-main">
      {/* 1. Desktop Sidebar */}
      <Sidebar
        currentView={currentView}
        onNavigate={(view) => setCurrentView(view)}
      />

      {/* 2. Main Content Area */}
      <div className="flex flex-col flex-1 h-full min-w-0 overflow-hidden">
        <Header
          onNavigate={(view) => setCurrentView(view)}
          calendarSystem={calendarSystem}
          hijriOffset={hijriOffset}
        />

        <main className="flex-1 overflow-y-auto p-4 md:p-6 pb-20 md:pb-6">
          <div className="max-w-6xl mx-auto">
            {renderActiveView()}
          </div>
        </main>

        {/* 3. Mobile Navigation */}
        <BottomNav
          currentView={currentView}
          onNavigate={(view) => setCurrentView(view)}
        />
      </div>

      {/* 4. Global Command Palette */}
      <CommandPalette onNavigate={(view) => setCurrentView(view)} />

      {/* 5. Startup Welcome & Discipline Modal */}
      {showStartupModal && (
        <StartupModal isOpen={showStartupModal} onClose={handleCloseStartup} />
      )}
    </div>
  );
}
