// src/components/focus/FocusTimer.tsx
import React, { useState, useEffect, useRef } from 'react';
import { useI18n } from '@/lib/i18n';
import { FOCUS_BREAK_PRESETS, shouldTriggerEyeNotice } from '@/domain/sessions/break-protocol';
import { focusAudio } from '@/lib/audio/focus-audio';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { logStudySessionAction } from '@/application/actions/session-actions';
import { BreakProtocolModal } from './BreakProtocolModal';
import { db } from '@/db/client';
import { categories, goals, projects, studySessions } from '@/db/schema';
import { eq } from 'drizzle-orm';
import {
  Play,
  Pause,
  Square,
  Volume2,
  VolumeX,
  Eye,
  Bookmark,
  CheckCircle2,
  Sparkles,
  Info,
  Clock,
  Timer as TimerIcon,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ActiveTimerState {
  mode: 'stopwatch' | 'timer';
  plannedMinutes: number;
  actualStartedAt: string;
  perfStart: number;
  elapsedSeconds: number;
  isRunning: boolean;
  categoryId: string;
  projectId?: string | null;
  goalId?: string | null;
  notes?: string;
  questionsCompleted?: number;
}

export function FocusTimer({ onSessionComplete }: { onSessionComplete?: () => void } = {}) {
  const { t } = useI18n();

  const [mode, setMode] = useState<'stopwatch' | 'timer'>('stopwatch');
  const [plannedMinutes, setPlannedMinutes] = useState<number>(25);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [actualStartedAt, setActualStartedAt] = useState<string>('');
  const [audioEnabled, setAudioEnabled] = useState<boolean>(false);

  // Categories, goals, projects for linking
  const [categoryList, setCategoryList] = useState<any[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('cat_academic');
  const [goalList, setGoalList] = useState<any[]>([]);
  const [selectedGoalId, setSelectedGoalId] = useState<string>('');
  const [projectList, setProjectList] = useState<any[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [questionsCompleted, setQuestionsCompleted] = useState<number>(0);
  const [sessionNotes, setSessionNotes] = useState<string>('');

  // Previous resume note
  const [previousResumeNote, setPreviousResumeNote] = useState<string | null>(null);

  // Break modal
  const [showBreakModal, setShowBreakModal] = useState<boolean>(false);
  const [breakMinutesForModal, setBreakMinutesForModal] = useState<number>(5);

  // Eye relaxation notice
  const [showEyeNotice, setShowEyeNotice] = useState<boolean>(false);

  // Load categories and most recent resume note on mount
  useEffect(() => {
    async function loadInitial() {
      try {
        const cats = await db.select().from(categories);
        setCategoryList(cats);
        if (cats[0]) setSelectedCategoryId(cats[0].id);

        const gls = await db.select().from(goals).where(eq(goals.status, 'ACTIVE'));
        setGoalList(gls);

        const prjs = await db.select().from(projects).where(eq(projects.status, 'ACTIVE'));
        setProjectList(prjs);

        const recent = await db.select().from(studySessions);
        const sorted = recent.sort((a, b) => b.startTimeUtc.localeCompare(a.startTimeUtc));
        const lastWithNote = sorted.find((s) => s.resumeNote && s.resumeNote.trim().length > 0);
        if (lastWithNote?.resumeNote) {
          setPreviousResumeNote(lastWithNote.resumeNote);
        }
      } catch (err) {
        console.error('Initial focus load error:', err);
      }
    }
    loadInitial();
  }, []);

  // Restore crashed/active timer from localStorage if present
  useEffect(() => {
    const saved = localStorage.getItem('daymark_active_timer');
    if (saved) {
      try {
        const parsed: ActiveTimerState = JSON.parse(saved);
        setMode(parsed.mode);
        setPlannedMinutes(parsed.plannedMinutes);
        setActualStartedAt(parsed.actualStartedAt);
        setSelectedCategoryId(parsed.categoryId);
        setSelectedProjectId(parsed.projectId || '');
        setSelectedGoalId(parsed.goalId || '');
        setSessionNotes(parsed.notes || '');
        setQuestionsCompleted(parsed.questionsCompleted || 0);

        if (parsed.isRunning && parsed.actualStartedAt) {
          const nowMs = Date.now();
          const startMs = new Date(parsed.actualStartedAt).getTime();
          const trueElapsed = Math.max(0, Math.floor((nowMs - startMs) / 1000));
          setElapsedSeconds(trueElapsed);
          setIsRunning(true);
        } else {
          setElapsedSeconds(parsed.elapsedSeconds || 0);
          setIsRunning(false);
        }
      } catch (e) {
        localStorage.removeItem('daymark_active_timer');
      }
    }
  }, []);

  // Main countdown / stopwatch tick
  useEffect(() => {
    let interval: any = null;
    if (isRunning) {
      interval = setInterval(() => {
        setElapsedSeconds((prev) => {
          const next = prev + 1;

          // Check eye relaxation banner
          const plannedSec = mode === 'timer' ? plannedMinutes * 60 : 3600;
          if (shouldTriggerEyeNotice(next, plannedSec)) {
            setShowEyeNotice(true);
            setTimeout(() => setShowEyeNotice(false), 20000);
          }

          // Check timer completion
          if (mode === 'timer' && next >= plannedMinutes * 60) {
            handleSessionCompleted(next);
            return plannedMinutes * 60;
          }

          return next;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRunning, mode, plannedMinutes]);

  // Persist state to localStorage on changes
  useEffect(() => {
    if (isRunning || elapsedSeconds > 0) {
      const state: ActiveTimerState = {
        mode,
        plannedMinutes,
        actualStartedAt,
        perfStart: performance.now(),
        elapsedSeconds,
        isRunning,
        categoryId: selectedCategoryId,
        projectId: selectedProjectId || null,
        goalId: selectedGoalId || null,
        notes: sessionNotes,
        questionsCompleted,
      };
      localStorage.setItem('daymark_active_timer', JSON.stringify(state));
    } else {
      localStorage.removeItem('daymark_active_timer');
    }
  }, [
    mode,
    plannedMinutes,
    actualStartedAt,
    elapsedSeconds,
    isRunning,
    selectedCategoryId,
    selectedProjectId,
    selectedGoalId,
    sessionNotes,
    questionsCompleted,
  ]);

  const handleStart = () => {
    if (!isRunning) {
      const now = new Date().toISOString();
      if (!actualStartedAt || elapsedSeconds === 0) {
        setActualStartedAt(now);
      }
      setIsRunning(true);
      if (audioEnabled) {
        focusAudio.startBrownNoise();
      }
    }
  };

  const handlePause = () => {
    setIsRunning(false);
    focusAudio.stopBrownNoise();
  };

  const handleToggleAudio = () => {
    const next = !audioEnabled;
    setAudioEnabled(next);
    if (next && isRunning) {
      focusAudio.startBrownNoise();
    } else {
      focusAudio.stopBrownNoise();
    }
  };

  const handlePresetSelect = (mins: number) => {
    if (isRunning) return;
    setPlannedMinutes(mins);
    setElapsedSeconds(0);
    const preset = FOCUS_BREAK_PRESETS.find((p) => p.focusMinutes === mins);
    if (preset) {
      setBreakMinutesForModal(preset.breakMinutes);
    }
  };

  const handleSessionCompleted = async (finalElapsedSec: number) => {
    setIsRunning(false);
    focusAudio.stopBrownNoise();

    // Trigger window focus and unminimize if setting enabled
    try {
      const win = getCurrentWindow();
      await win.unminimize();
      await win.setFocus();
    } catch (e) {
      // Non-desktop or permission fail-safe
    }

    const preset = FOCUS_BREAK_PRESETS.find((p) => p.focusMinutes === plannedMinutes);
    const breakMins = preset ? preset.breakMinutes : 5;
    setBreakMinutesForModal(breakMins);
    setShowBreakModal(true);
  };

  const handleStopAndSave = () => {
    if (elapsedSeconds < 30) {
      // Too short to record
      setIsRunning(false);
      setElapsedSeconds(0);
      setActualStartedAt('');
      localStorage.removeItem('daymark_active_timer');
      return;
    }
    const preset = FOCUS_BREAK_PRESETS.find((p) => p.focusMinutes === Math.round(elapsedSeconds / 60));
    setBreakMinutesForModal(preset ? preset.breakMinutes : 5);
    setShowBreakModal(true);
    setIsRunning(false);
    focusAudio.stopBrownNoise();
  };

  const handleFinishBreakAndSave = async (resumeNote: string) => {
    const nowIso = new Date().toISOString();
    const startIso = actualStartedAt || new Date(Date.now() - elapsedSeconds * 1000).toISOString();
    const todayCivil = nowIso.slice(0, 10);

    await logStudySessionAction({
      categoryId: selectedCategoryId,
      projectId: selectedProjectId || null,
      goalId: selectedGoalId || null,
      subjectTag: '',
      sessionType: 'STUDY',
      mode,
      sessionDate: todayCivil,
      startTimeUtc: startIso,
      endTimeUtc: nowIso,
      breakSeconds: breakMinutesForModal * 60,
      resumeNote: resumeNote.trim() || undefined,
      questionsCompleted: questionsCompleted > 0 ? questionsCompleted : null,
      notes: sessionNotes.trim() || undefined,
    });

    if (resumeNote.trim()) {
      setPreviousResumeNote(resumeNote.trim());
    }

    setShowBreakModal(false);
    setIsRunning(false);
    setElapsedSeconds(0);
    setActualStartedAt('');
    setSessionNotes('');
    setQuestionsCompleted(0);
    localStorage.removeItem('daymark_active_timer');
  };

  // Remaining and display time
  const targetTotalSec = mode === 'timer' ? plannedMinutes * 60 : 0;
  const displaySec = mode === 'timer' ? Math.max(0, targetTotalSec - elapsedSeconds) : elapsedSeconds;
  const mins = Math.floor(displaySec / 60);
  const secs = displaySec % 60;
  const progressRatio = mode === 'timer' && targetTotalSec > 0 ? Math.min(1.0, elapsedSeconds / targetTotalSec) : 0;

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto w-full p-4 md:p-6 animate-in fade-in duration-150">
      {/* 20-Minute Eye Relaxation Notice */}
      <AnimatePresence>
        {showEyeNotice && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-700 dark:text-amber-300 flex items-center justify-between text-xs font-bold shadow-md"
          >
            <div className="flex items-center gap-2">
              <Eye className="w-5 h-5 shrink-0 animate-bounce" />
              <span>{t('focus.eyeNoticeReminder')}</span>
            </div>
            <button
              type="button"
              onClick={() => setShowEyeNotice(false)}
              className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-[11px]"
            >
              {t('common.close')}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Previous Resume Note Banner */}
      {previousResumeNote && (
        <div className="p-3.5 rounded-2xl bg-accent/10 border border-accent/25 flex items-start gap-2.5 text-xs">
          <Bookmark className="w-4 h-4 text-accent shrink-0 mt-0.5" />
          <div className="flex flex-col gap-0.5">
            <span className="font-bold text-accent">{t('focus.resumeFromNoteTitle')}</span>
            <p className="text-text-main font-medium">{previousResumeNote}</p>
          </div>
        </div>
      )}

      {/* Mode Tabs: Stopwatch vs Timer */}
      <div className="flex items-center justify-between bg-surface p-1.5 rounded-2xl border border-border-subtle shadow-xs">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (isRunning) return;
              setMode('stopwatch');
              setElapsedSeconds(0);
            }}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
              mode === 'stopwatch'
                ? 'bg-accent text-white shadow-sm'
                : 'text-text-muted hover:text-text-main hover:bg-elevated'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{t('focus.tabStopwatch')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (isRunning) return;
              setMode('timer');
              setElapsedSeconds(0);
            }}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
              mode === 'timer'
                ? 'bg-accent text-white shadow-sm'
                : 'text-text-muted hover:text-text-main hover:bg-elevated'
            }`}
          >
            <TimerIcon className="w-4 h-4" />
            <span>{t('focus.tabTimer')}</span>
          </button>
        </div>

        {/* Audio Toggle */}
        <button
          type="button"
          onClick={handleToggleAudio}
          className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
            audioEnabled
              ? 'bg-accent/15 border-accent text-accent'
              : 'border-border-subtle text-text-muted hover:text-text-main'
          }`}
          title={t('focus.focusSound')}
        >
          {audioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          <span className="hidden sm:inline">{audioEnabled ? t.focus.brownNoise : t.focus.noiseDisabled}</span>
        </button>
      </div>

      {/* Timer Presets Buttons (if in timer mode) */}
      {mode === 'timer' && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {[25, 30, 45, 60, 75, 90, 120].map((mins) => {
              const active = plannedMinutes === mins;
              const preset = FOCUS_BREAK_PRESETS.find((p) => p.focusMinutes === mins);
              return (
                <button
                  key={mins}
                  type="button"
                  disabled={isRunning}
                  onClick={() => handlePresetSelect(mins)}
                  className={`flex-1 min-w-[70px] py-2.5 px-3 rounded-2xl border text-xs font-bold transition-all flex flex-col items-center gap-0.5 ${
                    active
                      ? 'bg-accent text-white border-accent shadow-sm scale-105'
                      : 'bg-surface border-border-subtle text-text-muted hover:bg-elevated hover:text-text-main'
                  }`}
                >
                  <span className="text-sm font-black">{mins}m</span>
                  <span className={`text-[10px] ${active ? 'text-white/80' : 'text-text-muted'}`}>
                    +{preset?.breakMinutes}m {t.focus.breakRest}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-text-muted italic text-center">
            {t('focus.presetDisclaimer')}
          </p>
        </div>
      )}

      {/* Main Circular Countdown Display */}
      <div className="flex flex-col items-center justify-center p-8 rounded-3xl bg-surface border border-border-subtle shadow-md relative overflow-hidden">
        <div className="relative w-72 h-72 flex items-center justify-center">
          {/* Circular SVG Ring */}
          <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r="44"
              className="stroke-elevated"
              strokeWidth="5"
              fill="transparent"
            />
            {mode === 'timer' && (
              <circle
                cx="50"
                cy="50"
                r="44"
                className="stroke-accent transition-all duration-1000 ease-linear"
                strokeWidth="5"
                strokeDasharray={276.46}
                strokeDashoffset={276.46 * (1 - progressRatio)}
                strokeLinecap="round"
                fill="transparent"
              />
            )}
          </svg>

          {/* Time text inside ring */}
          <div className="absolute inset-0 flex flex-col items-center justify-center font-mono tabular-nums select-none">
            <span className="text-5xl font-black text-text-main tracking-tight">
              {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
            </span>
            <span className="text-xs font-bold text-text-muted mt-2 uppercase tracking-widest">
              {isRunning ? t.focus.statusWorking : elapsedSeconds > 0 ? t.focus.statusPaused : t.focus.statusReady}
            </span>
          </div>
        </div>

        {/* Play / Pause / Stop Action Buttons */}
        <div className="flex items-center gap-4 mt-8">
          {!isRunning ? (
            <button
              type="button"
              onClick={handleStart}
              className="py-3.5 px-8 rounded-2xl bg-accent hover:opacity-95 text-white font-extrabold text-sm shadow-md flex items-center gap-2.5 transition-transform active:scale-95"
            >
              <Play className="w-5 h-5 fill-white" />
              <span>{elapsedSeconds > 0 ? t('focus.resumeFocus') : t('focus.startFocus')}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handlePause}
              className="py-3.5 px-8 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-sm shadow-md flex items-center gap-2.5 transition-transform active:scale-95"
            >
              <Pause className="w-5 h-5 fill-white" />
              <span>{t('focus.pauseFocus')}</span>
            </button>
          )}

          {elapsedSeconds > 0 && (
            <button
              type="button"
              onClick={handleStopAndSave}
              className="py-3.5 px-6 rounded-2xl bg-elevated hover:bg-elevated/80 text-text-main font-bold text-sm border border-border-subtle flex items-center gap-2 transition-transform active:scale-95"
            >
              <Square className="w-4 h-4 fill-text-main" />
              <span>{t('focus.stopAndSave')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Session Metadata Controls: Category, Goal, Project, Questions, Notes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-5 rounded-3xl bg-surface border border-border-subtle shadow-xs text-xs">
        {/* Category */}
        <div className="flex flex-col gap-1.5">
          <label className="font-bold text-text-main">{t('focus.categoryLabel')}</label>
          <select
            value={selectedCategoryId}
            onChange={(e) => setSelectedCategoryId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-elevated border border-border-subtle text-text-main font-medium focus:border-accent focus:outline-none"
          >
            {categoryList.map((c) => (
              <option key={c.id} value={c.id}>
                {t('category.' + c.id, c.name)}
              </option>
            ))}
          </select>
        </div>

        {/* Goal */}
        <div className="flex flex-col gap-1.5">
          <label className="font-bold text-text-main">{t('focus.goalLabel')}</label>
          <select
            value={selectedGoalId}
            onChange={(e) => setSelectedGoalId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-elevated border border-border-subtle text-text-main font-medium focus:border-accent focus:outline-none"
          >
            <option value="">{t.focus.noDirectGoal}</option>
            {goalList.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>
        </div>

        {/* Project */}
        <div className="flex flex-col gap-1.5">
          <label className="font-bold text-text-main">{t('focus.projectLabel')}</label>
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-elevated border border-border-subtle text-text-main font-medium focus:border-accent focus:outline-none"
          >
            <option value="">{t.focus.noDirectProject}</option>
            {projectList.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </div>

        {/* Questions Completed */}
        <div className="flex flex-col gap-1.5">
          <label className="font-bold text-text-main">{t('focus.questionsLabel')}</label>
          <input
            type="number"
            min={0}
            value={questionsCompleted || ''}
            onChange={(e) => setQuestionsCompleted(Number(e.target.value) || 0)}
            placeholder="0"
            className="w-full px-3 py-2 rounded-xl bg-elevated border border-border-subtle text-text-main font-medium focus:border-accent focus:outline-none"
          />
        </div>

        {/* Notes */}
        <div className="flex flex-col gap-1.5 md:col-span-2">
          <label className="font-bold text-text-main">{t('focus.notesLabel')}</label>
          <input
            type="text"
            value={sessionNotes}
            onChange={(e) => setSessionNotes(e.target.value)}
            placeholder={t.focus.topicPlaceholder}
            className="w-full px-3 py-2 rounded-xl bg-elevated border border-border-subtle text-text-main font-medium focus:border-accent focus:outline-none"
          />
        </div>
      </div>

      {/* Break Protocol Modal */}
      {showBreakModal && (
        <BreakProtocolModal
          totalBreakMinutes={breakMinutesForModal}
          initialResumeNote={previousResumeNote || ''}
          onFinishBreak={handleFinishBreakAndSave}
          onSkipBreak={() => handleFinishBreakAndSave('')}
        />
      )}
    </div>
  );
}
