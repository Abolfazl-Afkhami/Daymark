import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, CheckSquare, Plus, Trash2 } from 'lucide-react';
import { vaultService } from '@/application/services/vault-service';
import type { EnrichedMockExam } from '@/application/services/vault-service';
import { daymarkRepository } from '@/infrastructure/repositories/daymark-repository';
import type {
  CategoryRow,
  ExamInstituteRow,
  GoalRow,
  PracticeLogRow,
} from '@/infrastructure/db/schema';
import {
  calculateNegativeMarkingPercentage,
  computeNormalizedTaraz,
  validateTaraz,
} from '@/domain/study/study-engine';
import { formatDateBySystem, formatDigits } from '@/domain/calendar/format-date';
import type { CalendarSystem } from '@/domain/calendar/format-date';
import { useApp } from '@/application/stores/AppContext';
import { useToast } from '@/application/stores/ToastContext';
import { useI18n } from '@/i18n';
import { Select } from '@/components/ui/Select';
import { DatePicker } from '@/components/ui/DatePicker';
import { DeleteConfirmButton } from '@/components/ui/DeleteConfirmButton';
import { cn } from '@/lib/cn';

interface ExamAndPracticeManagerProps {
  subView: 'exams' | 'practice';
  categories: CategoryRow[];
}

interface SubjectDraft {
  id: string;
  subjectName: string;
  coefficient: number;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
}

export function ExamAndPracticeManager({ subView, categories }: ExamAndPracticeManagerProps) {
  const { preferences, logicalToday, dataRevision, bumpDataRevision } = useApp();
  const { t, locale } = useI18n();
  const toast = useToast();

  const [institutes, setInstitutes] = useState<ExamInstituteRow[]>([]);
  const [exams, setExams] = useState<EnrichedMockExam[]>([]);
  const [practices, setPractices] = useState<PracticeLogRow[]>([]);
  const [goals, setGoals] = useState<GoalRow[]>([]);

  // Exam form state
  const [examTitle, setExamTitle] = useState('');
  const [instituteId, setInstituteId] = useState('ghalamchi');
  const [examDate, setExamDate] = useState(logicalToday);
  const [rawTaraz, setRawTaraz] = useState('');
  const [rankCity, setRankCity] = useState('');
  const [rankCountry, setRankCountry] = useState('');
  const [examDuration, setExamDuration] = useState('180');
  const [subjects, setSubjects] = useState<SubjectDraft[]>([
    {
      id: 'sub-1',
      subjectName: t.vault.defaultSubject,
      coefficient: 1,
      totalQuestions: 30,
      correctCount: 20,
      wrongCount: 4,
    },
  ]);
  const [savingExam, setSavingExam] = useState(false);

  // Practice form state
  const [practiceTopic, setPracticeTopic] = useState('');
  const [practiceAreaId, setPracticeAreaId] = useState('cat_academic');
  const [practiceGoalId, setPracticeGoalId] = useState('');
  const [practiceDuration, setPracticeDuration] = useState('45');
  const [practiceTotal, setPracticeTotal] = useState('30');
  const [practiceCorrect, setPracticeCorrect] = useState('22');
  const [practiceWrong, setPracticeWrong] = useState('4');
  const [savingPractice, setSavingPractice] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [instList, examList, practiceList, goalList] = await Promise.all([
        vaultService.listInstitutes(),
        vaultService.listMockExams(),
        vaultService.listPracticeLogs(),
        daymarkRepository.listGoals(),
      ]);
      setInstitutes(instList);
      setExams(examList);
      setPractices(practiceList);
      setGoals(goalList);
      if (instList.length > 0 && !instList.some((i) => i.id === instituteId)) {
        setInstituteId(instList[0]!.id);
      }
    } catch (err) {
      toast.error(err);
    }
  }, [toast, instituteId]);

  useEffect(() => {
    void loadData();
  }, [loadData, dataRevision]);

  const activeInstitute = useMemo(
    () => institutes.find((i) => i.id === instituteId) ?? institutes[0],
    [institutes, instituteId]
  );

  const ceilingTaraz = activeInstitute?.ceilingTaraz ?? 10000;
  const numericTaraz = rawTaraz.trim() === '' ? null : Number(rawTaraz);
  const tarazInvalid =
    numericTaraz !== null && (!Number.isFinite(numericTaraz) || !validateTaraz(numericTaraz, ceilingTaraz));
  const normalizedPreview =
    numericTaraz !== null && !tarazInvalid
      ? computeNormalizedTaraz(numericTaraz, ceilingTaraz)
      : null;

  const instituteOptions = useMemo(
    () =>
      institutes.map((inst) => ({
        value: inst.id,
        label: inst.customName || (inst.nameKey ? t(inst.nameKey, inst.nameKey) : inst.id),
        badge: formatDigits(inst.ceilingTaraz, locale),
      })),
    [institutes, t, locale]
  );

  const categoryOptions = useMemo(
    () =>
      categories.map((c) => ({
        value: c.id,
        label: t(`category.${c.id}`, c.name),
        colorDot: c.colorHex,
      })),
    [categories, t]
  );

  const goalOptions = useMemo(
    () => [
      { value: '', label: t.focus.noDirectGoal },
      ...goals
        .filter((g) => g.status === 'ACTIVE')
        .map((g) => ({ value: g.id, label: g.title })),
    ],
    [goals, t.focus.noDirectGoal]
  );

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const addSubjectRow = () => {
    setSubjects((prev) => [
      ...prev,
      {
        id: `sub-${Date.now()}`,
        subjectName: '',
        coefficient: 1,
        totalQuestions: 20,
        correctCount: 0,
        wrongCount: 0,
      },
    ]);
  };

  const updateSubjectRow = (id: string, patch: Partial<SubjectDraft>) => {
    setSubjects((prev) => prev.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  };

  const removeSubjectRow = (id: string) => {
    setSubjects((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev));
  };

  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examTitle.trim() || tarazInvalid) return;
    setSavingExam(true);
    try {
      const validSubjects = subjects
        .filter((s) => s.subjectName.trim().length > 0 && s.totalQuestions > 0)
        .map((s) => ({
          subjectName: s.subjectName.trim(),
          coefficient: Math.max(1, Number(s.coefficient) || 1),
          totalQuestions: Math.max(1, Number(s.totalQuestions) || 1),
          correctCount: Math.max(0, Number(s.correctCount) || 0),
          wrongCount: Math.max(0, Number(s.wrongCount) || 0),
        }));

      await vaultService.createMockExam({
        title: examTitle.trim(),
        organization: activeInstitute
          ? activeInstitute.customName ||
            (activeInstitute.nameKey
              ? t(activeInstitute.nameKey, activeInstitute.nameKey)
              : activeInstitute.id)
          : instituteId,
        examDate: examDate || logicalToday,
        totalTaraz: numericTaraz,
        ceilingTaraz,
        rankCity: rankCity.trim() ? Number(rankCity) : null,
        rankCountry: rankCountry.trim() ? Number(rankCountry) : null,
        durationMinutes: Math.max(1, Number(examDuration) || 180),
        subjects: validSubjects,
      });

      setExamTitle('');
      setRawTaraz('');
      setRankCity('');
      setRankCountry('');
      toast.success(t.common.success);
      bumpDataRevision();
    } catch (err) {
      toast.error(err);
    } finally {
      setSavingExam(false);
    }
  };

  const handleSavePractice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!practiceTopic.trim()) return;
    setSavingPractice(true);
    try {
      await vaultService.createPracticeLog({
        areaId: practiceAreaId || null,
        goalId: practiceGoalId || null,
        topic: practiceTopic.trim(),
        totalQuestions: Math.max(1, Number(practiceTotal) || 1),
        correctCount: Math.max(0, Number(practiceCorrect) || 0),
        wrongCount: Math.max(0, Number(practiceWrong) || 0),
        durationMinutes: Math.max(1, Number(practiceDuration) || 15),
        civilDate: logicalToday,
        timeZone: preferences.timeZone,
      });
      setPracticeTopic('');
      toast.success(t.common.success);
      bumpDataRevision();
    } catch (err) {
      toast.error(err);
    } finally {
      setSavingPractice(false);
    }
  };

  const calSystem = preferences.calendarSystem as CalendarSystem;

  if (subView === 'practice') {
    const pTotal = Math.max(1, Number(practiceTotal) || 1);
    const pCorrect = Math.min(pTotal, Math.max(0, Number(practiceCorrect) || 0));
    const pWrong = Math.min(pTotal - pCorrect, Math.max(0, Number(practiceWrong) || 0));
    const pBlank = Math.max(0, pTotal - pCorrect - pWrong);
    const previewPct = calculateNegativeMarkingPercentage(pCorrect, pWrong, pTotal);

    return (
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={(e) => void handleSavePractice(e)}
          className="xl:col-span-5 bg-surface border border-border-subtle rounded-2xl p-5 shadow-card space-y-4"
        >
          <h3 className="font-display font-bold text-sm text-text-main flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-emerald-500" />
            <span>{t.vault.addPracticeTitle}</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-3 space-y-1">
              <label className="text-[11px] font-semibold text-text-muted">{t.common.title}</label>
              <input
                type="text"
                required
                value={practiceTopic}
                onChange={(e) => setPracticeTopic(e.target.value)}
                placeholder={t.vault.practiceTopicPlaceholder}
                className="w-full h-10 px-3.5 rounded-xl bg-canvas border border-border-subtle text-xs text-text-main placeholder:text-text-muted focus:outline-none focus:border-accent"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-text-muted">
                {t.focus.categoryLabel}
              </label>
              <Select
                value={practiceAreaId}
                onValueChange={setPracticeAreaId}
                options={categoryOptions}
                ariaLabel={t.focus.categoryLabel}
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-text-muted">
                {t.focus.goalLabel}
              </label>
              <Select
                value={practiceGoalId}
                onValueChange={setPracticeGoalId}
                options={goalOptions}
                ariaLabel={t.focus.goalLabel}
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-text-muted">
                {t.common.minutes}
              </label>
              <input
                type="number"
                min={1}
                max={960}
                value={practiceDuration}
                onChange={(e) => setPracticeDuration(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-canvas border border-border-subtle text-sm font-mono text-text-main focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-text-muted">
                {t.vault.totalQuestions}
              </label>
              <input
                type="number"
                min={1}
                value={practiceTotal}
                onChange={(e) => setPracticeTotal(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-canvas border border-border-subtle text-sm font-mono text-text-main focus:outline-none focus:border-accent"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-emerald-500">
                {t.vault.correctAnswers}
              </label>
              <input
                type="number"
                min={0}
                value={practiceCorrect}
                onChange={(e) => setPracticeCorrect(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-canvas border border-border-subtle text-sm font-mono text-text-main focus:outline-none focus:border-accent"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-rose-500">
                {t.vault.wrongAnswers}
              </label>
              <input
                type="number"
                min={0}
                value={practiceWrong}
                onChange={(e) => setPracticeWrong(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-canvas border border-border-subtle text-sm font-mono text-text-main focus:outline-none focus:border-accent"
              />
            </div>
            <div className="rounded-xl bg-elevated/70 border border-border-subtle px-3 py-2 flex flex-col justify-center">
              <span className="text-[10px] text-text-muted">{t.vault.accuracyPercentage}</span>
              <span className="font-mono font-extrabold text-sm text-accent tabular-nums">
                {formatDigits(`${previewPct}%`, locale)} ({formatDigits(pBlank, locale)}{' '}
                {t.vault.unansweredQuestions})
              </span>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingPractice || !practiceTopic.trim()}
              className="px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold shadow-xs disabled:opacity-50"
            >
              {t.vault.addPracticeBtn}
            </button>
          </div>
        </form>

        {/* Practice History */}
        <div className="xl:col-span-7 space-y-3">
          {practices.length === 0 ? (
            <div className="bg-surface border border-dashed border-border-subtle rounded-2xl p-10 text-center text-xs text-text-muted">
              {t.focus.noSessionsYet}
            </div>
          ) : (
            <div className="grid grid-cols-1 2xl:grid-cols-2 gap-3">
              {practices.map((p) => {
            const pct = calculateNegativeMarkingPercentage(
              p.correctCount,
              p.wrongCount,
              p.totalQuestions
            );
            const cat = p.areaId ? catMap.get(p.areaId) : undefined;
            const dateStr = formatDateBySystem(
              p.civilDate,
              calSystem,
              locale,
              preferences.hijriOffset,
              'medium'
            );

            return (
              <div
                key={p.id}
                className="bg-surface border border-border-subtle rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {cat && (
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: cat.colorHex }}
                      />
                    )}
                    <span className="font-display font-bold text-sm text-text-main truncate">
                      {p.topic}
                    </span>
                    <span className="text-[11px] font-mono text-text-muted">{dateStr}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono tabular-nums text-text-muted">
                    <span>
                      {t.vault.totalQuestions}: {formatDigits(p.totalQuestions, locale)}
                    </span>
                    <span className="text-emerald-500">
                      +{formatDigits(p.correctCount, locale)}
                    </span>
                    <span className="text-rose-500">-{formatDigits(p.wrongCount, locale)}</span>
                    <span>
                      {formatDigits(p.durationMinutes, locale)} {t.common.minutes}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                  <span
                    className={cn(
                      'px-3 py-1 rounded-xl font-mono font-extrabold text-xs tabular-nums',
                      pct >= 65
                        ? 'bg-emerald-500/12 text-emerald-500'
                        : pct >= 35
                        ? 'bg-amber-500/12 text-amber-500'
                        : 'bg-rose-500/12 text-rose-500'
                    )}
                  >
                    {formatDigits(`${pct}%`, locale)}
                  </span>
                  <DeleteConfirmButton
                    onDelete={async () => {
                      await vaultService.deletePracticeLog(p.id);
                      bumpDataRevision();
                    }}
                    itemLabel={p.topic}
                  />
                </div>
              </div>
            );
          })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Mock Exams Sub-View
  return (
    <div className="grid grid-cols-1 2xl:grid-cols-12 gap-5 items-start">
      <form
        onSubmit={(e) => void handleSaveExam(e)}
        className="2xl:col-span-6 bg-surface border border-border-subtle rounded-2xl p-5 shadow-card space-y-5"
      >
        <h3 className="font-display font-bold text-sm text-text-main flex items-center gap-2">
          <Award className="w-4 h-4 text-amber-500" />
          <span>{t.vault.addExamTitle}</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-text-muted">{t.common.title}</label>
            <input
              type="text"
              required
              value={examTitle}
              onChange={(e) => setExamTitle(e.target.value)}
              placeholder={t.common.titlePlaceholder}
              className="w-full h-10 px-3.5 rounded-xl bg-canvas border border-border-subtle text-xs text-text-main placeholder:text-text-muted focus:outline-none focus:border-accent"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-text-muted">{t.vault.institute}</label>
            <Select
              value={instituteId}
              onValueChange={setInstituteId}
              options={instituteOptions}
              ariaLabel={t.vault.institute}
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-text-muted">
              {t.vault.examDateLabel}
            </label>
            <DatePicker
              value={examDate}
              onChange={setExamDate}
              calendarSystem={calSystem}
              hijriOffset={preferences.hijriOffset}
              weekStartDay={preferences.weekStartDay}
              todayCivilDate={logicalToday}
              ariaLabel={t.vault.examDateLabel}
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-text-muted">
              {t.vault.taraz} ({t.vault.ceilingTaraz}: {formatDigits(ceilingTaraz, locale)})
            </label>
            <input
              type="number"
              min={0}
              max={ceilingTaraz}
              value={rawTaraz}
              onChange={(e) => setRawTaraz(e.target.value)}
              placeholder={`0 - ${ceilingTaraz}`}
              className={cn(
                'w-full h-10 px-3 rounded-xl bg-canvas border text-sm font-mono text-text-main focus:outline-none',
                tarazInvalid
                  ? 'border-status-missed focus:border-status-missed'
                  : 'border-border-subtle focus:border-accent'
              )}
            />
            {tarazInvalid && (
              <p className="text-[11px] text-status-missed font-medium">
                {t.vault.invalidTarazError.replace('{max}', formatDigits(ceilingTaraz, locale))}
              </p>
            )}
            {normalizedPreview !== null && (
              <p className="text-[11px] text-emerald-500 font-mono font-semibold tabular-nums">
                {t.vault.normalizedTaraz}: {formatDigits(normalizedPreview, locale)} /{' '}
                {formatDigits(10000, locale)}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-text-muted">
                {t.vault.cityRank}
              </label>
              <input
                type="number"
                min={1}
                value={rankCity}
                onChange={(e) => setRankCity(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-canvas border border-border-subtle text-sm font-mono text-text-main focus:outline-none focus:border-accent"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-text-muted">
                {t.vault.countryRank}
              </label>
              <input
                type="number"
                min={1}
                value={rankCountry}
                onChange={(e) => setRankCountry(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-canvas border border-border-subtle text-sm font-mono text-text-main focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-text-muted">{t.common.minutes}</label>
            <input
              type="number"
              min={1}
              max={600}
              value={examDuration}
              onChange={(e) => setExamDuration(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-canvas border border-border-subtle text-sm font-mono text-text-main focus:outline-none focus:border-accent"
            />
          </div>
        </div>

        {/* Multi-Subject Breakdown */}
        <div className="space-y-2.5 pt-2 border-t border-border-subtle">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-text-main">{t.vault.subjectsBreakdown}</span>
            <button
              type="button"
              onClick={addSubjectRow}
              className="text-xs font-bold text-accent hover:underline flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.common.add}</span>
            </button>
          </div>

          <div className="space-y-2">
            {subjects.map((sub) => {
              const pct = calculateNegativeMarkingPercentage(
                sub.correctCount,
                sub.wrongCount,
                sub.totalQuestions
              );
              return (
                <div
                  key={sub.id}
                  className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-canvas border border-border-subtle"
                >
                  <input
                    type="text"
                    value={sub.subjectName}
                    onChange={(e) => updateSubjectRow(sub.id, { subjectName: e.target.value })}
                    placeholder={t.vault.defaultSubject}
                    className="col-span-12 sm:col-span-4 h-9 px-2.5 rounded-lg bg-surface border border-border-subtle text-xs text-text-main focus:outline-none focus:border-accent"
                  />
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={sub.coefficient}
                    onChange={(e) =>
                      updateSubjectRow(sub.id, { coefficient: Math.max(1, Number(e.target.value) || 1) })
                    }
                    title={t.vault.coeffLabel}
                    className="col-span-3 sm:col-span-1 h-9 px-2 rounded-lg bg-surface border border-border-subtle text-xs font-mono text-center text-text-main"
                  />
                  <input
                    type="number"
                    min={1}
                    value={sub.totalQuestions}
                    onChange={(e) =>
                      updateSubjectRow(sub.id, {
                        totalQuestions: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    title={t.vault.totalQuestions}
                    className="col-span-3 sm:col-span-2 h-9 px-2 rounded-lg bg-surface border border-border-subtle text-xs font-mono text-center text-text-main"
                  />
                  <input
                    type="number"
                    min={0}
                    value={sub.correctCount}
                    onChange={(e) =>
                      updateSubjectRow(sub.id, {
                        correctCount: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    title={t.vault.correctAnswers}
                    className="col-span-3 sm:col-span-2 h-9 px-2 rounded-lg bg-surface border border-emerald-500/30 text-xs font-mono text-center text-emerald-500"
                  />
                  <input
                    type="number"
                    min={0}
                    value={sub.wrongCount}
                    onChange={(e) =>
                      updateSubjectRow(sub.id, {
                        wrongCount: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    title={t.vault.wrongAnswers}
                    className="col-span-3 sm:col-span-1 h-9 px-2 rounded-lg bg-surface border border-rose-500/30 text-xs font-mono text-center text-rose-500"
                  />
                  <div className="col-span-10 sm:col-span-1 text-center text-xs font-mono font-bold text-accent tabular-nums">
                    {formatDigits(`${pct}%`, locale)}
                  </div>
                  <div className="col-span-2 sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeSubjectRow(sub.id)}
                      className="p-1.5 rounded-lg text-text-muted hover:text-status-missed hover:bg-status-missed/10"
                      aria-label={t.common.delete}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingExam || !examTitle.trim() || tarazInvalid}
            className="px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold shadow-xs disabled:opacity-50"
          >
            {t.vault.addExamBtn}
          </button>
        </div>
      </form>

      {/* Exams History */}
      <div className="2xl:col-span-6">
        {exams.length === 0 ? (
          <div className="bg-surface border border-dashed border-border-subtle rounded-2xl p-10 text-center text-xs text-text-muted">
            {t.vault.noExamsYet}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-2 gap-4">
          {exams.map((exam) => {
            const dateStr = formatDateBySystem(
              exam.examDate,
              calSystem,
              locale,
              preferences.hijriOffset,
              'medium'
            );
            return (
              <div
                key={exam.id}
                className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-card space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-display font-bold text-sm text-text-main">{exam.title}</h4>
                    <div className="text-[11px] text-text-muted mt-0.5">
                      {exam.organization} · <span className="font-mono">{dateStr}</span>
                    </div>
                  </div>
                  <DeleteConfirmButton
                    onDelete={async () => {
                      await vaultService.deleteMockExam(exam.id);
                      bumpDataRevision();
                    }}
                    itemLabel={exam.title}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-canvas border border-border-subtle p-2">
                    <div className="text-[10px] text-text-muted">{t.vault.taraz}</div>
                    <div className="font-mono font-extrabold text-sm text-text-main tabular-nums">
                      {exam.totalTaraz !== null ? formatDigits(exam.totalTaraz, locale) : '—'}
                    </div>
                  </div>
                  <div className="rounded-xl bg-accent-soft/60 border border-accent/25 p-2">
                    <div className="text-[10px] text-accent">{t.vault.normalizedTaraz}</div>
                    <div className="font-mono font-extrabold text-sm text-accent tabular-nums">
                      {exam.normalizedTaraz !== null
                        ? formatDigits(Math.round(exam.normalizedTaraz), locale)
                        : '—'}
                    </div>
                  </div>
                  <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-2">
                    <div className="text-[10px] text-emerald-500">{t.vault.percentage}</div>
                    <div className="font-mono font-extrabold text-sm text-emerald-500 tabular-nums">
                      {formatDigits(`${exam.overallPercentage}%`, locale)}
                    </div>
                  </div>
                </div>

                {exam.subjects.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-border-subtle">
                    {exam.subjects.map((sub) => (
                      <span
                        key={sub.id}
                        className="px-2 py-0.5 rounded-md bg-elevated text-[11px] text-text-main font-mono tabular-nums"
                      >
                        {sub.subjectName}: {formatDigits(`${sub.rawPercentage}%`, locale)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          </div>
        )}
      </div>
    </div>
  );
}
