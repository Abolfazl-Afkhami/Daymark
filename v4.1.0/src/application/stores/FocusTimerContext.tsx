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
import { resolveBreakMinutesForDuration } from '@/domain/sessions/break-protocol';
import {
  buildNetSessionWindow,
  clampTimerMinutes,
  completeTimer,
  computeTimerSnapshot,
  createInitialTimerState,
  extendTimerMinutes,
  markEyeNoticeSeen,
  MIN_LOGGABLE_SECONDS,
  pauseTimer,
  resetTimer,
  restorePersistedTimerState,
  setTimerPlannedMinutes,
  startOrResumeTimer,
  switchTimerMode,
} from '@/domain/sessions/timer-engine';
import type {
  FocusMode,
  FocusTimerEngineState,
  FocusTimerStatus,
} from '@/domain/sessions/timer-engine';
import { focusAudio } from '@/infrastructure/audio/focus-audio';
import type { AmbientNoiseMode } from '@/infrastructure/audio/focus-audio';
import {
  bringWindowToFrontUrgent,
  cancelFocusAlarm,
  listenFocusAlarmComplete,
  releaseUrgentTopmost,
  scheduleFocusAlarm,
} from '@/infrastructure/platform/tauri-bridge';
import { useApp } from './AppContext';
import { useToast } from './ToastContext';
import { useI18n } from '@/i18n';
import type { StudySessionRow } from '@/infrastructure/db/schema';

export type { FocusMode, FocusTimerStatus };
export type SessionType = StudySessionRow['sessionType'];

interface PersistedFocusPayload {
  engine: FocusTimerEngineState;
  categoryId: string;
  projectId: string;
  goalId: string;
  sessionType: SessionType;
  questionsCompleted: number;
  notes: string;
}

const TIMER_STORAGE_KEY = 'daymark_v4_active_timer_v2';
const LEGACY_TIMER_STORAGE_KEY = 'daymark_v4_active_timer';

interface FocusTimerContextValue {
  mode: FocusMode;
  status: FocusTimerStatus;
  setMode: (mode: FocusMode) => void;
  plannedMinutes: number;
  selectPresetMinutes: (minutes: number) => void;
  setCustomMinutes: (minutes: number) => void;
  extendMinutes: (deltaMinutes: number) => void;
  isRunning: boolean;
  elapsedSeconds: number;
  remainingSeconds: number;
  displaySeconds: number;
  progressRatio: number;
  progressPercent: number;
  estimatedEndAtMs: number | null;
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
  reset: () => void;
  stopAndOpenBreak: () => void;
  startQuickTimer: (minutes: number, note?: string) => void;
  finishBreakAndSave: (resumeNote: string, actualBreakSeconds: number) => Promise<void>;
}

const FocusTimerContext = createContext<FocusTimerContextValue | null>(null);

export function FocusTimerProvider({ children }: { children: React.ReactNode }) {
  const { preferences, logicalToday, bumpDataRevision } = useApp();
  const { t } = useI18n();
  const toast = useToast();

  const [engine, setEngine] = useState<FocusTimerEngineState>(() =>
    createInitialTimerState('timer', 25)
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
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

  const engineRef = useRef<FocusTimerEngineState>(engine);
  engineRef.current = engine;

  const bringToFrontRef = useRef<boolean>(preferences.bringToFrontOnBreak === 1);
  bringToFrontRef.current = preferences.bringToFrontOnBreak === 1;

  const completedTriggerRef = useRef<boolean>(false);

  // Trigger completion flow once cleanly (from JS tick, visibility resync, OR native Rust alarm)
  const triggerSmartTimerCompletion = useCallback((atMs: number) => {
    if (completedTriggerRef.current) return;
    const current = engineRef.current;
    if (current.mode !== 'timer') return;

    completedTriggerRef.current = true;
    const finished = completeTimer(current, atMs);
    engineRef.current = finished;
    setEngine(finished);
    setNowMs(atMs);

    void cancelFocusAlarm();
    focusAudio.notifySessionComplete();

    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate([240, 120, 240, 120, 400]);
      }
    } catch {
      // ignore unsupported vibration
    }

    if (bringToFrontRef.current) {
      void bringWindowToFrontUrgent(true);
    }

    setBreakMinutesForModal(resolveBreakMinutesForDuration(finished.plannedMinutes));
    setShowBreakModal(true);
  }, []);

  // Load latest resume note once
  useEffect(() => {
    void sessionService
      .getLatestResumeNote()
      .then((note) => {
        if (note) setPreviousResumeNote(note);
      })
      .catch(() => {});
  }, []);

  // Restore persisted v2 state cleanly on boot
  useEffect(() => {
    try {
      window.localStorage.removeItem(LEGACY_TIMER_STORAGE_KEY);
      const raw = window.localStorage.getItem(TIMER_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<PersistedFocusPayload>;
      const bootNow = Date.now();
      const restored = restorePersistedTimerState(parsed.engine, bootNow);
      if (!restored) {
        window.localStorage.removeItem(TIMER_STORAGE_KEY);
        return;
      }

      if (parsed.categoryId) setCategoryId(parsed.categoryId);
      if (parsed.projectId !== undefined) setProjectId(parsed.projectId);
      if (parsed.goalId !== undefined) setGoalId(parsed.goalId);
      if (parsed.sessionType) setSessionType(parsed.sessionType);
      if (typeof parsed.questionsCompleted === 'number') {
        setQuestionsCompleted(parsed.questionsCompleted);
      }
      if (parsed.notes !== undefined) setSessionNotes(parsed.notes);

      engineRef.current = restored;
      setEngine(restored);
      setNowMs(bootNow);

      if (restored.status === 'completed' && restored.mode === 'timer') {
        completedTriggerRef.current = true;
        setBreakMinutesForModal(resolveBreakMinutesForDuration(restored.plannedMinutes));
        setShowBreakModal(true);
      }
    } catch {
      window.localStorage.removeItem(TIMER_STORAGE_KEY);
    }
  }, []);

  // Persist active state cleanly whenever engine or metadata changes
  useEffect(() => {
    try {
      if (engine.status !== 'idle' || engine.accumulatedMs > 0) {
        const payload: PersistedFocusPayload = {
          engine,
          categoryId,
          projectId,
          goalId,
          sessionType,
          questionsCompleted,
          notes: sessionNotes,
        };
        window.localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(payload));
      } else {
        window.localStorage.removeItem(TIMER_STORAGE_KEY);
      }
    } catch {
      // ignore storage quota errors
    }
  }, [engine, categoryId, projectId, goalId, sessionType, questionsCompleted, sessionNotes]);

  // Schedule or cancel the native Rust background watchdog whenever running timer state changes
  useEffect(() => {
    if (engine.mode === 'timer' && engine.status === 'running') {
      const snap = computeTimerSnapshot(engine, Date.now());
      if (snap.remainingMs > 0) {
        void scheduleFocusAlarm(snap.remainingMs, preferences.bringToFrontOnBreak === 1);
      } else {
        triggerSmartTimerCompletion(Date.now());
      }
    } else {
      void cancelFocusAlarm();
    }
  }, [
    engine.mode,
    engine.status,
    engine.plannedMinutes,
    engine.segmentStartedAtMs,
    engine.accumulatedMs,
    preferences.bringToFrontOnBreak,
    triggerSmartTimerCompletion,
  ]);

  // Cancel native watchdog on unmount
  useEffect(() => {
    return () => {
      void cancelFocusAlarm();
    };
  }, []);

  // Listen for native Rust background watchdog completion event
  useEffect(() => {
    let active = true;
    let unlisten: (() => void) | null = null;

    void listenFocusAlarmComplete(() => {
      if (!active) return;
      const cur = engineRef.current;
      if (cur.mode === 'timer' && cur.status === 'running') {
        triggerSmartTimerCompletion(Date.now());
      }
    }).then((fn) => {
      if (active) {
        unlisten = fn;
      } else {
        fn();
      }
    });

    return () => {
      active = false;
      if (unlisten) unlisten();
    };
  }, [triggerSmartTimerCompletion]);

  // Wall-clock 250ms UI tick + immediate resync on visibilitychange / window focus
  useEffect(() => {
    if (engine.status !== 'running') return;

    const syncClock = () => {
      const currentNow = Date.now();
      setNowMs(currentNow);
      const snap = computeTimerSnapshot(engineRef.current, currentNow);
      if (snap.shouldShowEyeNotice) {
        setShowEyeNotice(true);
        setEngine((prev) => markEyeNoticeSeen(prev, snap.eyeNoticeMilestone));
      }
      if (snap.isTimerCompleted) {
        triggerSmartTimerCompletion(currentNow);
      }
    };

    syncClock();
    const intervalId = window.setInterval(syncClock, 250);

    const onVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        syncClock();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityOrFocus);
    window.addEventListener('focus', syncClock);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
      window.removeEventListener('focus', syncClock);
    };
  }, [engine.status, triggerSmartTimerCompletion]);

  // Auto-dismiss eye care notice after 20 seconds
  useEffect(() => {
    if (!showEyeNotice) return;
    const timer = window.setTimeout(() => setShowEyeNotice(false), 20_000);
    return () => window.clearTimeout(timer);
  }, [showEyeNotice]);

  const snapshot = useMemo(() => computeTimerSnapshot(engine, nowMs), [engine, nowMs]);
  const isRunning = engine.status === 'running';

  const setMode = useCallback((next: FocusMode) => {
    setEngine((prev) => {
      if (prev.status === 'running') return prev;
      completedTriggerRef.current = false;
      return switchTimerMode(prev, next);
    });
    setNowMs(Date.now());
  }, []);

  const selectPresetMinutes = useCallback((minutes: number) => {
    const clamped = clampTimerMinutes(minutes);
    setEngine((prev) => {
      if (prev.status === 'running') return prev;
      completedTriggerRef.current = false;
      return setTimerPlannedMinutes(prev, clamped);
    });
    setBreakMinutesForModal(resolveBreakMinutesForDuration(clamped));
    setNowMs(Date.now());
  }, []);

  const setCustomMinutes = useCallback((minutes: number) => {
    const clamped = clampTimerMinutes(minutes);
    setEngine((prev) => {
      if (prev.status === 'running') return prev;
      completedTriggerRef.current = false;
      return setTimerPlannedMinutes(prev, clamped);
    });
    setBreakMinutesForModal(resolveBreakMinutesForDuration(clamped));
    setNowMs(Date.now());
  }, []);

  const extendMinutes = useCallback((deltaMinutes: number) => {
    const ts = Date.now();
    setEngine((prev) => extendTimerMinutes(prev, deltaMinutes, ts));
    setNowMs(ts);
  }, []);

  const setNoiseMode = useCallback(
    (next: AmbientNoiseMode) => {
      setNoiseModeState(next);
      if (next === 'off') {
        focusAudio.stopNoise();
      } else if (engineRef.current.status === 'running') {
        focusAudio.startNoise(next, noiseVolume);
      }
    },
    [noiseVolume]
  );

  const setNoiseVolume = useCallback((vol: number) => {
    setNoiseVolumeState(vol);
    focusAudio.setVolume(vol);
  }, []);

  const start = useCallback(() => {
    const ts = Date.now();
    completedTriggerRef.current = false;
    setEngine((prev) => startOrResumeTimer(prev, ts));
    setNowMs(ts);
    if (noiseMode !== 'off') {
      focusAudio.startNoise(noiseMode, noiseVolume);
    }
  }, [noiseMode, noiseVolume]);

  const pause = useCallback(() => {
    const ts = Date.now();
    setEngine((prev) => pauseTimer(prev, ts));
    setNowMs(ts);
    focusAudio.stopNoise();
    void cancelFocusAlarm();
  }, []);

  const reset = useCallback(() => {
    completedTriggerRef.current = false;
    focusAudio.stopNoise();
    void cancelFocusAlarm();
    void releaseUrgentTopmost();
    setShowEyeNotice(false);
    setEngine((prev) => resetTimer(prev));
    setNowMs(Date.now());
    window.localStorage.removeItem(TIMER_STORAGE_KEY);
  }, []);

  const stopAndOpenBreak = useCallback(() => {
    const ts = Date.now();
    focusAudio.stopNoise();
    void cancelFocusAlarm();

    const snap = computeTimerSnapshot(engineRef.current, ts);
    if (snap.elapsedSeconds < MIN_LOGGABLE_SECONDS) {
      completedTriggerRef.current = false;
      setEngine((prev) => resetTimer(prev));
      setNowMs(ts);
      window.localStorage.removeItem(TIMER_STORAGE_KEY);
      toast.info(t.focus.tooShortDiscarded);
      return;
    }

    const finished = completeTimer(engineRef.current, ts);
    engineRef.current = finished;
    setEngine(finished);
    setNowMs(ts);

    const approxMins = Math.max(1, Math.round(snap.elapsedSeconds / 60));
    setBreakMinutesForModal(resolveBreakMinutesForDuration(approxMins));
    setShowBreakModal(true);
  }, [toast, t.focus.tooShortDiscarded]);

  const startQuickTimer = useCallback(
    (minutes: number, note?: string) => {
      const ts = Date.now();
      const clamped = clampTimerMinutes(minutes);
      completedTriggerRef.current = false;
      const next = startOrResumeTimer(createInitialTimerState('timer', clamped), ts);
      engineRef.current = next;
      setEngine(next);
      setNowMs(ts);
      if (note) setSessionNotes(note);
      if (noiseMode !== 'off') {
        focusAudio.startNoise(noiseMode, noiseVolume);
      }
    },
    [noiseMode, noiseVolume]
  );

  const finishBreakAndSave = useCallback(
    async (resumeNote: string, actualBreakSeconds: number) => {
      const saveNowMs = Date.now();
      const windowBounds = buildNetSessionWindow(engineRef.current, saveNowMs);

      try {
        await sessionService.logSession({
          categoryId: categoryId || 'cat_academic',
          projectId: projectId || null,
          goalId: goalId || null,
          subjectTag: sessionNotes.trim().slice(0, 60) || null,
          sessionType,
          mode: engineRef.current.mode,
          sessionDate: logicalToday,
          startTimeUtc: windowBounds.startTimeUtc,
          endTimeUtc: windowBounds.endTimeUtc,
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
        setShowEyeNotice(false);
        setEngine((prev) => resetTimer(prev));
        setNowMs(Date.now());
        setSessionNotes('');
        setQuestionsCompleted(0);
        completedTriggerRef.current = false;
        window.localStorage.removeItem(TIMER_STORAGE_KEY);
        void cancelFocusAlarm();
        void releaseUrgentTopmost();
      }
    },
    [
      categoryId,
      projectId,
      goalId,
      sessionNotes,
      sessionType,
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
      mode: engine.mode,
      status: engine.status,
      setMode,
      plannedMinutes: engine.plannedMinutes,
      selectPresetMinutes,
      setCustomMinutes,
      extendMinutes,
      isRunning,
      elapsedSeconds: snapshot.elapsedSeconds,
      remainingSeconds: snapshot.remainingSeconds,
      displaySeconds: snapshot.displaySeconds,
      progressRatio: snapshot.progressRatio,
      progressPercent: snapshot.progressPercent,
      estimatedEndAtMs: snapshot.estimatedEndAtMs,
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
      reset,
      stopAndOpenBreak,
      startQuickTimer,
      finishBreakAndSave,
    }),
    [
      engine.mode,
      engine.status,
      engine.plannedMinutes,
      setMode,
      selectPresetMinutes,
      setCustomMinutes,
      extendMinutes,
      isRunning,
      snapshot.elapsedSeconds,
      snapshot.remainingSeconds,
      snapshot.displaySeconds,
      snapshot.progressRatio,
      snapshot.progressPercent,
      snapshot.estimatedEndAtMs,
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
      reset,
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
