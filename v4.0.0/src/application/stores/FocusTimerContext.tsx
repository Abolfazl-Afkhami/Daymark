import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { sessionService } from '@/application/services/session-service';
import {
  resolveBreakMinutesForDuration,
  shouldTriggerEyeNotice,
} from '@/domain/sessions/break-protocol';
import { focusAudio } from '@/infrastructure/audio/focus-audio';
import type { AmbientNoiseMode } from '@/infrastructure/audio/focus-audio';
import { bringWindowToFront } from '@/infrastructure/platform/tauri-bridge';
import { useApp } from './AppContext';
import { useToast } from './ToastContext';
import { useI18n } from '@/i18n';
import type { StudySessionRow } from '@/infrastructure/db/schema';

export type FocusMode = 'stopwatch' | 'timer';
export type SessionType = StudySessionRow['sessionType'];

interface PersistedTimerState {
  mode: FocusMode;
  plannedMinutes: number;
  actualStartedAt: string;
  elapsedSeconds: number;
  isRunning: boolean;
  categoryId: string;
  projectId: string;
  goalId: string;
  sessionType: SessionType;
  questionsCompleted: number;
  notes: string;
}

const TIMER_STORAGE_KEY = 'daymark_v4_active_timer';

interface FocusTimerContextValue {
  mode: FocusMode;
  setMode: (mode: FocusMode) => void;
  plannedMinutes: number;
  selectPresetMinutes: (minutes: number) => void;
  isRunning: boolean;
  elapsedSeconds: number;
  noiseMode: AmbientNoiseMode;
  setNoiseMode: (mode: AmbientNoiseMode) => void;
  noiseVolume: number;
  setNoiseVolume: (vol: number) => void;
  categoryId: string;
  setCategoryId: (id: string) => void;
  projectId: string;
  setProjectId: (id: string) => void;
  goalId: string;
  setGoalId: (id: string) => void;
  sessionType: SessionType;
  setSessionType: (type: SessionType) => void;
  questionsCompleted: number;
  setQuestionsCompleted: (n: number) => void;
  sessionNotes: string;
  setSessionNotes: (notes: string) => void;
  previousResumeNote: string | null;
  showEyeNotice: boolean;
  dismissEyeNotice: () => void;
  showBreakModal: boolean;
  breakMinutesForModal: number;
  start: () => void;
  pause: () => void;
  stopAndOpenBreak: () => void;
  startQuickTimer: (minutes: number, note?: string) => void;
  finishBreakAndSave: (resumeNote: string, actualBreakSeconds: number) => Promise<void>;
}

const FocusTimerContext = createContext<FocusTimerContextValue | null>(null);

export function FocusTimerProvider({ children }: { children: React.ReactNode }) {
  const { preferences, logicalToday, bumpDataRevision } = useApp();
  const { t } = useI18n();
  const toast = useToast();

  const [mode, setModeState] = useState<FocusMode>('stopwatch');
  const [plannedMinutes, setPlannedMinutes] = useState<number>(25);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [actualStartedAt, setActualStartedAt] = useState<string>('');
  const [noiseMode, setNoiseModeState] = useState<AmbientNoiseMode>('off');
  const [noiseVolume, setNoiseVolumeState] = useState<number>(0.16);

  const [categoryId, setCategoryId] = useState<string>('cat_academic');
  const [projectId, setProjectId] = useState<string>('');
  const [goalId, setGoalId] = useState<string>('');
  const [sessionType, setSessionType] = useState<SessionType>('STUDY');
  const [questionsCompleted, setQuestionsCompleted] = useState<number>(0);
  const [sessionNotes, setSessionNotes] = useState<string>('');
  const [previousResumeNote, setPreviousResumeNote] = useState<string | null>(null);

  const [showEyeNotice, setShowEyeNotice] = useState<boolean>(false);
  const [showBreakModal, setShowBreakModal] = useState<boolean>(false);
  const [breakMinutesForModal, setBreakMinutesForModal] = useState<number>(5);

  const completedTriggerRef = useRef(false);

  // Load latest resume note once
  useEffect(() => {
    void sessionService
      .getLatestResumeNote()
      .then((note) => {
        if (note) setPreviousResumeNote(note);
      })
      .catch(() => {});
  }, []);

  // Restore persisted active timer if app closed mid-session
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(TIMER_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<PersistedTimerState>;
      if (parsed.mode === 'stopwatch' || parsed.mode === 'timer') setModeState(parsed.mode);
      if (typeof parsed.plannedMinutes === 'number') setPlannedMinutes(parsed.plannedMinutes);
      if (parsed.actualStartedAt) setActualStartedAt(parsed.actualStartedAt);
      if (parsed.categoryId) setCategoryId(parsed.categoryId);
      if (parsed.projectId !== undefined) setProjectId(parsed.projectId);
      if (parsed.goalId !== undefined) setGoalId(parsed.goalId);
      if (parsed.sessionType) setSessionType(parsed.sessionType);
      if (typeof parsed.questionsCompleted === 'number') {
        setQuestionsCompleted(parsed.questionsCompleted);
      }
      if (parsed.notes !== undefined) setSessionNotes(parsed.notes);

      if (parsed.isRunning && parsed.actualStartedAt) {
        const diffSec = Math.max(
          0,
          Math.floor((Date.now() - new Date(parsed.actualStartedAt).getTime()) / 1000)
        );
        setElapsedSeconds(diffSec);
        setIsRunning(true);
      } else if (typeof parsed.elapsedSeconds === 'number') {
        setElapsedSeconds(parsed.elapsedSeconds);
      }
    } catch {
      window.localStorage.removeItem(TIMER_STORAGE_KEY);
    }
  }, []);

  // Persist active state cleanly
  useEffect(() => {
    try {
      if (isRunning || elapsedSeconds > 0) {
        const snapshot: PersistedTimerState = {
          mode,
          plannedMinutes,
          actualStartedAt,
          elapsedSeconds,
          isRunning,
          categoryId,
          projectId,
          goalId,
          sessionType,
          questionsCompleted,
          notes: sessionNotes,
        };
        window.localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(snapshot));
      } else {
        window.localStorage.removeItem(TIMER_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  }, [
    mode,
    plannedMinutes,
    actualStartedAt,
    elapsedSeconds,
    isRunning,
    categoryId,
    projectId,
    goalId,
    sessionType,
    questionsCompleted,
    sessionNotes,
  ]);

  // 1-second timer interval (pure state tick; side effects handled cleanly in effect below!)
  useEffect(() => {
    if (!isRunning) return;
    const handle = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(handle);
  }, [isRunning]);

  // Watch elapsedSeconds for eye care notice & smart timer completion
  useEffect(() => {
    if (!isRunning || elapsedSeconds <= 0) return;

    const plannedSec = mode === 'timer' ? plannedMinutes * 60 : 3600;
    if (shouldTriggerEyeNotice(elapsedSeconds, plannedSec)) {
      setShowEyeNotice(true);
    }

    if (mode === 'timer' && elapsedSeconds >= plannedMinutes * 60 && !completedTriggerRef.current) {
      completedTriggerRef.current = true;
      setIsRunning(false);
      focusAudio.stopNoise();
      if (preferences.bringToFrontOnBreak === 1) {
        void bringWindowToFront();
      }
      setBreakMinutesForModal(resolveBreakMinutesForDuration(plannedMinutes));
      setShowBreakModal(true);
    }
  }, [elapsedSeconds, isRunning, mode, plannedMinutes, preferences.bringToFrontOnBreak]);

  // Auto-dismiss eye care notice after 20 seconds
  useEffect(() => {
    if (!showEyeNotice) return;
    const timer = window.setTimeout(() => setShowEyeNotice(false), 20_000);
    return () => window.clearTimeout(timer);
  }, [showEyeNotice]);

  const setMode = useCallback(
    (next: FocusMode) => {
      if (isRunning) return;
      setModeState(next);
      setElapsedSeconds(0);
      completedTriggerRef.current = false;
    },
    [isRunning]
  );

  const selectPresetMinutes = useCallback(
    (minutes: number) => {
      if (isRunning) return;
      setPlannedMinutes(minutes);
      setElapsedSeconds(0);
      completedTriggerRef.current = false;
      setBreakMinutesForModal(resolveBreakMinutesForDuration(minutes));
    },
    [isRunning]
  );

  const setNoiseMode = useCallback(
    (next: AmbientNoiseMode) => {
      setNoiseModeState(next);
      if (next === 'off') {
        focusAudio.stopNoise();
      } else if (isRunning) {
        focusAudio.startNoise(next, noiseVolume);
      }
    },
    [isRunning, noiseVolume]
  );

  const setNoiseVolume = useCallback((vol: number) => {
    setNoiseVolumeState(vol);
    focusAudio.setVolume(vol);
  }, []);

  const start = useCallback(() => {
    completedTriggerRef.current = false;
    if (!actualStartedAt || elapsedSeconds === 0) {
      setActualStartedAt(new Date().toISOString());
    }
    setIsRunning(true);
    if (noiseMode !== 'off') {
      focusAudio.startNoise(noiseMode, noiseVolume);
    }
  }, [actualStartedAt, elapsedSeconds, noiseMode, noiseVolume]);

  const pause = useCallback(() => {
    setIsRunning(false);
    focusAudio.stopNoise();
  }, []);

  const stopAndOpenBreak = useCallback(() => {
    setIsRunning(false);
    focusAudio.stopNoise();
    if (elapsedSeconds < 30) {
      setElapsedSeconds(0);
      setActualStartedAt('');
      window.localStorage.removeItem(TIMER_STORAGE_KEY);
      toast.info(t.focus.tooShortDiscarded);
      return;
    }
    const approxMins = Math.max(1, Math.round(elapsedSeconds / 60));
    setBreakMinutesForModal(resolveBreakMinutesForDuration(approxMins));
    setShowBreakModal(true);
  }, [elapsedSeconds, toast, t.focus.tooShortDiscarded]);

  const startQuickTimer = useCallback(
    (minutes: number, note?: string) => {
      completedTriggerRef.current = false;
      setModeState('timer');
      setPlannedMinutes(minutes);
      setElapsedSeconds(0);
      setActualStartedAt(new Date().toISOString());
      if (note) setSessionNotes(note);
      setIsRunning(true);
      if (noiseMode !== 'off') {
        focusAudio.startNoise(noiseMode, noiseVolume);
      }
    },
    [noiseMode, noiseVolume]
  );

  const finishBreakAndSave = useCallback(
    async (resumeNote: string, actualBreakSeconds: number) => {
      const nowIso = new Date().toISOString();
      const startIso =
        actualStartedAt || new Date(Date.now() - Math.max(60, elapsedSeconds) * 1000).toISOString();

      try {
        await sessionService.logSession({
          categoryId: categoryId || 'cat_academic',
          projectId: projectId || null,
          goalId: goalId || null,
          subjectTag: sessionNotes.trim().slice(0, 60) || null,
          sessionType,
          mode,
          sessionDate: logicalToday,
          startTimeUtc: startIso,
          endTimeUtc: nowIso,
          timeZone: preferences.timeZone,
          breakSeconds: Math.max(0, Math.round(actualBreakSeconds)),
          resumeNote: resumeNote.trim() || null,
          questionsCompleted: questionsCompleted > 0 ? questionsCompleted : null,
          notes: sessionNotes.trim() || null,
        });

        if (resumeNote.trim()) {
          setPreviousResumeNote(resumeNote.trim());
        }
        toast.success(t.focus.sessionSavedToast);
        bumpDataRevision();
      } catch (err) {
        toast.error(err);
      } finally {
        setShowBreakModal(false);
        setIsRunning(false);
        setElapsedSeconds(0);
        setActualStartedAt('');
        setSessionNotes('');
        setQuestionsCompleted(0);
        completedTriggerRef.current = false;
        window.localStorage.removeItem(TIMER_STORAGE_KEY);
      }
    },
    [
      actualStartedAt,
      elapsedSeconds,
      categoryId,
      projectId,
      goalId,
      sessionNotes,
      sessionType,
      mode,
      logicalToday,
      preferences.timeZone,
      questionsCompleted,
      toast,
      t.focus.sessionSavedToast,
      bumpDataRevision,
    ]
  );

  const dismissEyeNotice = useCallback(() => setShowEyeNotice(false), []);

  const value = useMemo<FocusTimerContextValue>(
    () => ({
      mode,
      setMode,
      plannedMinutes,
      selectPresetMinutes,
      isRunning,
      elapsedSeconds,
      noiseMode,
      setNoiseMode,
      noiseVolume,
      setNoiseVolume,
      categoryId,
      setCategoryId,
      projectId,
      setProjectId,
      goalId,
      setGoalId,
      sessionType,
      setSessionType,
      questionsCompleted,
      setQuestionsCompleted,
      sessionNotes,
      setSessionNotes,
      previousResumeNote,
      showEyeNotice,
      dismissEyeNotice,
      showBreakModal,
      breakMinutesForModal,
      start,
      pause,
      stopAndOpenBreak,
      startQuickTimer,
      finishBreakAndSave,
    }),
    [
      mode,
      setMode,
      plannedMinutes,
      selectPresetMinutes,
      isRunning,
      elapsedSeconds,
      noiseMode,
      setNoiseMode,
      noiseVolume,
      setNoiseVolume,
      categoryId,
      projectId,
      goalId,
      sessionType,
      questionsCompleted,
      sessionNotes,
      previousResumeNote,
      showEyeNotice,
      dismissEyeNotice,
      showBreakModal,
      breakMinutesForModal,
      start,
      pause,
      stopAndOpenBreak,
      startQuickTimer,
      finishBreakAndSave,
    ]
  );

  return <FocusTimerContext.Provider value={value}>{children}</FocusTimerContext.Provider>;
}

export function useFocusTimer(): FocusTimerContextValue {
  const ctx = useContext(FocusTimerContext);
  if (!ctx) throw new Error('useFocusTimer must be used inside FocusTimerProvider');
  return ctx;
}
