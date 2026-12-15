import { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Coffee, ShieldCheck, Sparkles } from 'lucide-react';
import { BREAK_STAGES, getBreakStage } from '@/domain/sessions/break-protocol';
import { focusAudio } from '@/infrastructure/audio/focus-audio';
import { releaseUrgentTopmost } from '@/infrastructure/platform/tauri-bridge';
import { formatDigits } from '@/domain/calendar/format-date';
import { useI18n } from '@/i18n';
import { Modal } from '@/components/ui/Dialog';
import { cn } from '@/lib/cn';

interface BreakProtocolModalProps {
  open: boolean;
  plannedBreakMinutes: number;
  onComplete: (resumeNote: string, actualBreakSeconds: number) => Promise<void>;
}

export function BreakProtocolModal({
  open,
  plannedBreakMinutes,
  onComplete,
}: BreakProtocolModalProps) {
  const { t, locale } = useI18n();
  const totalBreakSeconds = Math.max(60, plannedBreakMinutes * 60);

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [resumeNote, setResumeNote] = useState('');
  const [saving, setSaving] = useState(false);

  const startedAtRef = useRef<number | null>(null);
  const chimePlayedRef = useRef<boolean>(false);

  // Wall-clock driven break countdown (immune to background WebView throttling)
  useEffect(() => {
    if (!open) {
      startedAtRef.current = null;
      chimePlayedRef.current = false;
      setElapsedSeconds(0);
      setResumeNote('');
      setSaving(false);
      return;
    }

    startedAtRef.current = Date.now();
    chimePlayedRef.current = false;

    const syncElapsed = () => {
      if (startedAtRef.current === null) return;
      const elapsed = Math.max(0, Math.floor((Date.now() - startedAtRef.current) / 1000));
      setElapsedSeconds(elapsed);
      if (elapsed >= totalBreakSeconds && !chimePlayedRef.current) {
        chimePlayedRef.current = true;
        focusAudio.notifySessionComplete();
      }
    };

    const handle = window.setInterval(syncElapsed, 250);
    document.addEventListener('visibilitychange', syncElapsed);

    return () => {
      window.clearInterval(handle);
      document.removeEventListener('visibilitychange', syncElapsed);
    };
  }, [open, totalBreakSeconds]);

  const remaining = Math.max(0, totalBreakSeconds - elapsedSeconds);
  const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
  const ss = String(remaining % 60).padStart(2, '0');
  const progressPct = Math.min(100, Math.round((elapsedSeconds / totalBreakSeconds) * 100));
  const currentStage = getBreakStage(elapsedSeconds, totalBreakSeconds);

  const handleFinish = async (skipBreakTime: boolean) => {
    setSaving(true);
    try {
      void releaseUrgentTopmost();
      const finalElapsed =
        startedAtRef.current !== null
          ? Math.max(0, Math.floor((Date.now() - startedAtRef.current) / 1000))
          : elapsedSeconds;
      await onComplete(resumeNote, skipBreakTime ? 0 : finalElapsed);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={(next) => {
        if (!next && !saving) {
          void handleFinish(true);
        }
      }}
      title={t.break.modalTitle}
      maxWidthClass="max-w-xl"
      hideCloseButton
    >
      <div className="space-y-5" onPointerDown={() => void releaseUrgentTopmost()}>
        {/* Countdown Hero */}
        <div className="rounded-2xl bg-canvas border border-border-subtle p-5 text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/12 text-emerald-500 text-xs font-bold">
            <Coffee className="w-3.5 h-3.5" />
            <span>
              {t.focus.activePhase}: {t(currentStage.titleKey)}
            </span>
          </div>

          <div
            dir="ltr"
            className="text-4xl sm:text-5xl font-display font-extrabold font-mono tabular-nums text-text-main tracking-tight"
          >
            {formatDigits(`${mm}:${ss}`, locale)}
          </div>

          <p className="text-xs text-text-muted max-w-md mx-auto leading-relaxed">
            {t(currentStage.descKey)}
          </p>

          <div className="h-2 w-full bg-elevated rounded-full overflow-hidden mt-2">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* 4 Protocol Stages Stepper */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {BREAK_STAGES.map((stage) => {
            const isActive = currentStage.stage === stage.stage;
            const isDone = currentStage.stage > stage.stage || remaining === 0;
            return (
              <div
                key={stage.stage}
                className={cn(
                  'rounded-xl border p-2.5 text-xs transition-all',
                  isActive
                    ? 'bg-accent-soft border-accent/40 text-accent font-bold'
                    : isDone
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'
                    : 'bg-canvas border-border-subtle text-text-muted'
                )}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-mono text-[10px] font-bold">
                    {formatDigits(stage.stage, locale)}
                  </span>
                  {isDone && <CheckCircle2 className="w-3.5 h-3.5" />}
                </div>
                <div className="text-[11px] leading-snug line-clamp-2">{t(stage.titleKey)}</div>
              </div>
            );
          })}
        </div>

        {/* Stage 1 Resume Anchor Note */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-text-main flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-accent" />
            <span>{t.break.resumeInputLabel}</span>
          </label>
          <input
            type="text"
            value={resumeNote}
            onChange={(e) => setResumeNote(e.target.value)}
            placeholder={t.break.resumeInputPlaceholder}
            className="w-full h-10 px-3.5 rounded-xl bg-canvas border border-border-subtle text-xs text-text-main placeholder:text-text-muted focus:outline-none focus:border-accent"
          />
        </div>

        {/* Avoid & Golden Rules */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
          <div className="rounded-xl bg-rose-500/8 border border-rose-500/20 p-3 space-y-1.5">
            <div className="font-bold text-rose-500 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{t.break.avoidTitle}</span>
            </div>
            <ul className="space-y-1 text-text-muted list-disc ps-4">
              <li>{t.break.avoid1}</li>
              <li>{t.break.avoid2}</li>
              <li>{t.break.avoid3}</li>
            </ul>
          </div>

          <div className="rounded-xl bg-emerald-500/8 border border-emerald-500/20 p-3 space-y-1.5">
            <div className="font-bold text-emerald-500 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{t.break.rulesTitle}</span>
            </div>
            <ul className="space-y-1 text-text-muted list-disc ps-4">
              <li>{t.break.ruleMental}</li>
              <li>{t.break.rulePhysical}</li>
              <li>{t.break.ruleAction}</li>
            </ul>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-border-subtle">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleFinish(true)}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-text-muted hover:text-text-main hover:bg-elevated transition-colors disabled:opacity-50"
          >
            {t.break.skipBreak}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleFinish(false)}
            className="px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold shadow-xs transition-all active:scale-[0.98] disabled:opacity-50"
          >
            {t.break.finishBreak}
          </button>
        </div>
      </div>
    </Modal>
  );
}
