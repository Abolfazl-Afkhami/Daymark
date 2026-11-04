// src/components/vault/ExamAndPracticeManager.tsx
import React, { useState, useEffect } from 'react';
import {
  createPracticeLogAction,
  createMockExamAction,
  deleteMockExamAction,
  deletePracticeLogAction,
} from '@/application/actions/vault-actions';
import { validateTaraz, computeNormalizedTaraz } from '@/domain/study/study-engine';
import { db } from '@/db/client';
import { examInstitutes } from '@/db/schema';
import { useI18n } from '@/lib/i18n';
import {
  Award,
  BookOpen,
  Plus,
  Trash2,
  AlertCircle,
  TrendingUp,
  Layers,
  Clock,
  CheckCircle2,
  Calculator,
} from 'lucide-react';

export interface ExamInstituteItem {
  id: string;
  nameKey: string | null;
  customName: string | null;
  ceilingTaraz: number;
  isSystem: number;
}

interface CategoryOption {
  id: string;
  name: string;
  colorHex?: string;
}

interface GoalOption {
  id: string;
  title: string;
}

export interface PracticeLogItem {
  id: string;
  area_id: string | null;
  topic: string;
  total_questions: number;
  correct_count: number;
  wrong_count: number;
  blank_count: number;
  duration_minutes: number;
  civil_date: string;
}

export interface MockExamSubjectItem {
  id: string;
  exam_id: string;
  subject_name: string;
  coefficient: number;
  total_questions: number;
  correct_count: number;
  wrong_count: number;
  blank_count: number;
  raw_percentage: number;
  subject_taraz: number | null;
}

export interface MockExamItem {
  id: string;
  title: string;
  organization: string | null;
  exam_date: string;
  total_taraz: number | null;
  ceiling_taraz?: number | null;
  normalized_taraz?: number | null;
  rank_city: number | null;
  rank_country: number | null;
  overall_percentage: number;
  duration_minutes: number;
  notes: string | null;
  subjects?: MockExamSubjectItem[];
}

interface Props {
  categories: CategoryOption[];
  questionGoals?: GoalOption[];
  practiceLogs: PracticeLogItem[];
  mockExams: MockExamItem[];
  todayDate: string;
  onRefresh: () => void;
}

export function ExamAndPracticeManager({
  categories,
  questionGoals = [],
  practiceLogs,
  mockExams,
  todayDate,
  onRefresh,
}: Props) {
  const { t } = useI18n();

  const [activeTab, setActiveTab] = useState<'EXAMS' | 'PRACTICE'>('EXAMS');

  // Institutes list from SQLite
  const [institutes, setInstitutes] = useState<ExamInstituteItem[]>([]);
  const [selectedInstituteId, setSelectedInstituteId] = useState<string>('ghalamchi');

  // Mock Exam Form State
  const [examTitle, setExamTitle] = useState('');
  const [examDate, setExamDate] = useState(todayDate);
  const [totalTaraz, setTotalTaraz] = useState<number | ''>('');
  const [rankCity, setRankCity] = useState<number | ''>('');
  const [rankCountry, setRankCountry] = useState<number | ''>('');
  const [durationMinutes, setDurationMinutes] = useState<number | ''>(210);
  const [notes, setNotes] = useState('');
  const [subjects, setSubjects] = useState<
    Array<{
      areaId: string | null;
      subjectName: string;
      coefficient: number;
      totalQuestions: number;
      correctCount: number;
      wrongCount: number;
      blankCount: number;
      subjectTaraz: number | null;
    }>
  >([
    {
      areaId: categories[0]?.id || null,
      subjectName: t('vault.defaultSubject'),
      coefficient: 4,
      totalQuestions: 30,
      correctCount: 20,
      wrongCount: 3,
      blankCount: 7,
      subjectTaraz: 7200,
    },
  ]);

  // Practice Log Form State
  const [practiceAreaId, setPracticeAreaId] = useState<string>(categories[0]?.id || '');
  const [practiceGoalId, setPracticeGoalId] = useState<string>('');
  const [practiceTopic, setPracticeTopic] = useState('');
  const [practiceTotal, setPracticeTotal] = useState<number>(30);
  const [practiceCorrect, setPracticeCorrect] = useState<number>(22);
  const [practiceWrong, setPracticeWrong] = useState<number>(4);
  const [practiceDuration, setPracticeDuration] = useState<number>(45);

  useEffect(() => {
    async function loadInstitutes() {
      try {
        const rows = await db.select().from(examInstitutes);
        if (rows.length > 0) {
          setInstitutes(rows as ExamInstituteItem[]);
          setSelectedInstituteId(rows[0]!.id);
        }
      } catch (e) {
        console.error('Failed to load institutes:', e);
      }
    }
    loadInstitutes();
  }, []);

  const activeInstitute = institutes.find((i) => i.id === selectedInstituteId) || {
    id: 'ghalamchi',
    ceilingTaraz: 8283,
    nameKey: 'institute.ghalamchi',
    customName: null,
    isSystem: 1,
  };

  const isTarazValid =
    totalTaraz === '' ||
    validateTaraz(Number(totalTaraz), activeInstitute.ceilingTaraz);

  const normalizedScore =
    totalTaraz !== '' && isTarazValid
      ? computeNormalizedTaraz(Number(totalTaraz), activeInstitute.ceilingTaraz)
      : null;

  const handleAddSubject = () => {
    setSubjects((prev) => [
      ...prev,
      {
        areaId: categories[0]?.id || null,
        subjectName: '',
        coefficient: 3,
        totalQuestions: 25,
        correctCount: 0,
        wrongCount: 0,
        blankCount: 25,
        subjectTaraz: null,
      },
    ]);
  };

  const handleRemoveSubject = (idx: number) => {
    setSubjects((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubjectChange = (idx: number, field: string, val: any) => {
    setSubjects((prev) => {
      const next = [...prev];
      const cur = { ...next[idx]! };
      (cur as any)[field] = val;
      if (['totalQuestions', 'correctCount', 'wrongCount'].includes(field)) {
        const tot = Number(cur.totalQuestions) || 0;
        const c = Number(cur.correctCount) || 0;
        const w = Number(cur.wrongCount) || 0;
        cur.blankCount = Math.max(0, tot - (c + w));
      }
      next[idx] = cur;
      return next;
    });
  };

  const handleSubmitExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examTitle.trim() || !isTarazValid) return;

    await createMockExamAction({
      title: examTitle.trim(),
      organization: activeInstitute.id,
      examDate,
      totalTaraz: totalTaraz === '' ? null : Number(totalTaraz),
      ceilingTaraz: activeInstitute.ceilingTaraz,
      rankCity: rankCity === '' ? null : Number(rankCity),
      rankCountry: rankCountry === '' ? null : Number(rankCountry),
      durationMinutes: Number(durationMinutes) || 0,
      notes: notes.trim() || undefined,
      subjects,
    });

    setExamTitle('');
    setTotalTaraz('');
    onRefresh();
  };

  const handleSubmitPractice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!practiceTopic.trim()) return;

    await createPracticeLogAction({
      areaId: practiceAreaId || null,
      goalId: practiceGoalId || null,
      topic: practiceTopic.trim(),
      totalQuestions: practiceTotal,
      correctCount: practiceCorrect,
      wrongCount: practiceWrong,
      blankCount: Math.max(0, practiceTotal - (practiceCorrect + practiceWrong)),
      durationMinutes: practiceDuration,
      civilDate: todayDate,
    });

    setPracticeTopic('');
    onRefresh();
  };

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto w-full p-4 md:p-6 animate-in fade-in duration-150">
      {/* Top Switcher: Mock Exams vs Practice Logs */}
      <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-surface border border-border-subtle shadow-xs w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('EXAMS')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'EXAMS'
              ? 'bg-accent text-white shadow-sm'
              : 'text-text-muted hover:text-text-main hover:bg-elevated'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>{t('vault.tabExams')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('PRACTICE')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'PRACTICE'
              ? 'bg-accent text-white shadow-sm'
              : 'text-text-muted hover:text-text-main hover:bg-elevated'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>{t('vault.tabPractice')}</span>
        </button>
      </div>

      {/* EXAMS TAB */}
      {activeTab === 'EXAMS' && (
        <div className="flex flex-col gap-6">
          {/* Create Exam Form Card */}
          <form
            onSubmit={handleSubmitExam}
            className="p-6 rounded-3xl bg-surface border border-border-subtle shadow-sm flex flex-col gap-5"
          >
            <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
              <h3 className="text-sm font-bold text-text-main flex items-center gap-2">
                <Award className="w-5 h-5 text-accent" />
                <span>{t('vault.addExamTitle')}</span>
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
              {/* Title */}
              <div className="flex flex-col gap-1.5 md:col-span-2">
                <label className="font-bold text-text-main">{t('vault.addExamTitle')}</label>
                <input
                  type="text"
                  required
                  value={examTitle}
                  onChange={(e) => setExamTitle(e.target.value)}
                  placeholder={t('common.titlePlaceholder')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-elevated border border-border-subtle text-text-main focus:border-accent focus:outline-none"
                />
              </div>

              {/* Institute Selector from exam_institutes */}
              <div className="flex flex-col gap-1.5">
                <label className="font-bold text-text-main">{t('vault.institute')}</label>
                <select
                  value={selectedInstituteId}
                  onChange={(e) => setSelectedInstituteId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-elevated border border-border-subtle text-text-main font-medium focus:border-accent focus:outline-none"
                >
                  {institutes.map((inst) => (
                    <option key={inst.id} value={inst.id}>
                      {inst.nameKey ? t(inst.nameKey, inst.id) : inst.customName || inst.id} ({t('vault.ceilingTaraz')}: {inst.ceilingTaraz})
                    </option>
                  ))}
                </select>
              </div>

              {/* Exam Date */}
              <div className="flex flex-col gap-1.5">
                <label className="font-bold text-text-main">{t('common.today')}</label>
                <input
                  type="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-elevated border border-border-subtle text-text-main focus:border-accent focus:outline-none"
                />
              </div>

              {/* Raw Taraz with Instant Ceiling Validation */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-text-main">{t('vault.taraz')}</label>
                  <span className="text-[10px] text-text-muted">
                    {t('vault.ceilingTaraz')}: {activeInstitute.ceilingTaraz}
                  </span>
                </div>
                <input
                  type="number"
                  min={0}
                  value={totalTaraz}
                  onChange={(e) =>
                    setTotalTaraz(e.target.value === '' ? '' : Number(e.target.value))
                  }
                  placeholder={`${activeInstitute.ceilingTaraz}`}
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-elevated border text-text-main focus:outline-none font-bold ${
                    !isTarazValid
                      ? 'border-status-missed text-status-missed'
                      : 'border-border-subtle focus:border-accent'
                  }`}
                />
                {!isTarazValid && (
                  <span className="text-[10px] font-bold text-status-missed flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {t('vault.invalidTarazError')}
                  </span>
                )}
                {normalizedScore !== null && (
                  <span className="text-[10px] font-bold text-status-complete flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" />
                    {t('vault.normalizedTaraz')}: {normalizedScore} / 10,000
                  </span>
                )}
              </div>

              {/* City Rank */}
              <div className="flex flex-col gap-1.5">
                <label className="font-bold text-text-main">{t('vault.cityRank')}</label>
                <input
                  type="number"
                  value={rankCity}
                  onChange={(e) =>
                    setRankCity(e.target.value === '' ? '' : Number(e.target.value))
                  }
                  placeholder={t('common.optional')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-elevated border border-border-subtle text-text-main focus:border-accent focus:outline-none"
                />
              </div>

              {/* Country Rank */}
              <div className="flex flex-col gap-1.5">
                <label className="font-bold text-text-main">{t('vault.countryRank')}</label>
                <input
                  type="number"
                  value={rankCountry}
                  onChange={(e) =>
                    setRankCountry(e.target.value === '' ? '' : Number(e.target.value))
                  }
                  placeholder={t('common.optional')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-elevated border border-border-subtle text-text-main focus:border-accent focus:outline-none"
                />
              </div>

              {/* Duration Minutes */}
              <div className="flex flex-col gap-1.5">
                <label className="font-bold text-text-main">{t('common.minute')}</label>
                <input
                  type="number"
                  value={durationMinutes}
                  onChange={(e) =>
                    setDurationMinutes(e.target.value === '' ? '' : Number(e.target.value))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-elevated border border-border-subtle text-text-main focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            {/* Subjects Table */}
            <div className="flex flex-col gap-3 pt-3 border-t border-border-subtle">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-text-main">
                  {t('vault.tabExams')} ({subjects.length})
                </span>
                <button
                  type="button"
                  onClick={handleAddSubject}
                  className="px-3 py-1.5 rounded-xl bg-elevated hover:bg-elevated/80 text-text-main text-xs font-bold border border-border-subtle flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t('common.add')}</span>
                </button>
              </div>

              <div className="space-y-2">
                {subjects.map((sub, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-2 md:grid-cols-7 gap-2 p-3 rounded-2xl bg-elevated/50 border border-border-subtle text-xs items-center"
                  >
                    <input
                      type="text"
                      value={sub.subjectName}
                      onChange={(e) => handleSubjectChange(idx, 'subjectName', e.target.value)}
                      placeholder={t('common.title')}
                      className="px-2.5 py-1.5 rounded-lg bg-surface border border-border-subtle font-bold"
                    />
                    <input
                      type="number"
                      min={1}
                      value={sub.coefficient}
                      onChange={(e) =>
                        handleSubjectChange(idx, 'coefficient', Number(e.target.value) || 1)
                      }
                      placeholder="1"
                      className="px-2.5 py-1.5 rounded-lg bg-surface border border-border-subtle"
                    />
                    <input
                      type="number"
                      min={1}
                      value={sub.totalQuestions}
                      onChange={(e) =>
                        handleSubjectChange(idx, 'totalQuestions', Number(e.target.value) || 1)
                      }
                      placeholder={t('common.questions')}
                      className="px-2.5 py-1.5 rounded-lg bg-surface border border-border-subtle"
                    />
                    <input
                      type="number"
                      min={0}
                      value={sub.correctCount}
                      onChange={(e) =>
                        handleSubjectChange(idx, 'correctCount', Number(e.target.value) || 0)
                      }
                      placeholder={t('vault.correctAnswers')}
                      className="px-2.5 py-1.5 rounded-lg bg-surface border border-border-subtle text-status-complete font-bold"
                    />
                    <input
                      type="number"
                      min={0}
                      value={sub.wrongCount}
                      onChange={(e) =>
                        handleSubjectChange(idx, 'wrongCount', Number(e.target.value) || 0)
                      }
                      placeholder={t('vault.wrongAnswers')}
                      className="px-2.5 py-1.5 rounded-lg bg-surface border border-border-subtle text-status-missed font-bold"
                    />
                    <input
                      type="number"
                      value={sub.subjectTaraz || ''}
                      onChange={(e) =>
                        handleSubjectChange(
                          idx,
                          'subjectTaraz',
                          e.target.value === '' ? null : Number(e.target.value)
                        )
                      }
                      placeholder={t('vault.taraz')}
                      className="px-2.5 py-1.5 rounded-lg bg-surface border border-border-subtle"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveSubject(idx)}
                      className="p-1.5 text-text-muted hover:text-status-missed self-center justify-self-end"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={!examTitle.trim() || !isTarazValid}
              className="py-3 px-6 rounded-2xl bg-accent text-white font-extrabold text-xs shadow-md self-end flex items-center gap-2 transition-transform active:scale-95 disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{t('vault.addExamTitle')}</span>
            </button>
          </form>

          {/* Exams History List */}
          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-bold text-text-main">
              {t('vault.tabExams')} ({mockExams.length})
            </h3>
            {mockExams.length === 0 ? (
              <div className="p-8 rounded-2xl bg-surface border border-dashed border-border-subtle text-center text-xs text-text-muted">
                {t('vault.noExamsYet')}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {mockExams.map((ex) => (
                  <div
                    key={ex.id}
                    className="p-5 rounded-2xl bg-surface border border-border-subtle shadow-xs flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex flex-col gap-1">
                        <span className="text-sm font-extrabold text-text-main">
                          {ex.title}
                        </span>
                        <div className="flex items-center gap-2 text-[11px] text-text-muted">
                          <span>{ex.exam_date}</span>
                          {ex.organization && (
                            <span className="px-2 py-0.5 rounded-md bg-elevated font-bold text-accent">
                              {ex.organization}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteMockExamAction(ex.id);
                          onRefresh();
                        }}
                        className="p-1.5 rounded-lg text-text-muted hover:text-status-missed hover:bg-status-missed/10 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-elevated/60 text-center text-xs">
                      <div>
                        <span className="text-[10px] text-text-muted block">{t('vault.taraz')}</span>
                        <span className="font-extrabold text-text-main">
                          {ex.total_taraz ?? '-'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-text-muted block">{t('vault.normalizedTaraz')}</span>
                        <span className="font-extrabold text-accent">
                          {ex.normalized_taraz ? `${ex.normalized_taraz}` : '-'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-text-muted block">{t('vault.percentage')}</span>
                        <span className="font-extrabold text-status-complete">
                          {ex.overall_percentage}%
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* PRACTICE TAB */}
      {activeTab === 'PRACTICE' && (
        <div className="flex flex-col gap-6">
          <form
            onSubmit={handleSubmitPractice}
            className="p-6 rounded-3xl bg-surface border border-border-subtle shadow-sm flex flex-col gap-4 text-xs"
          >
            <h3 className="text-sm font-bold text-text-main flex items-center gap-2 pb-2 border-b border-border-subtle">
              <BookOpen className="w-5 h-5 text-accent" />
              <span>{t('vault.addPracticeTitle')}</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="font-bold text-text-main">{t('vault.addPracticeTitle')}</label>
                <input
                  type="text"
                  required
                  value={practiceTopic}
                  onChange={(e) => setPracticeTopic(e.target.value)}
                  placeholder={t('vault.practiceTopicPlaceholder')}
                  className="w-full px-3.5 py-2 rounded-xl bg-elevated border border-border-subtle text-text-main focus:border-accent focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-bold text-text-main">{t('focus.categoryLabel')}</label>
                <select
                  value={practiceAreaId}
                  onChange={(e) => setPracticeAreaId(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-elevated border border-border-subtle text-text-main focus:border-accent focus:outline-none"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-bold text-text-main">{t('common.minute')}</label>
                <input
                  type="number"
                  min={1}
                  value={practiceDuration}
                  onChange={(e) => setPracticeDuration(Number(e.target.value) || 1)}
                  className="w-full px-3.5 py-2 rounded-xl bg-elevated border border-border-subtle text-text-main focus:border-accent focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-bold text-text-main">{t('vault.totalQuestions')}</label>
                <input
                  type="number"
                  min={1}
                  value={practiceTotal}
                  onChange={(e) => setPracticeTotal(Number(e.target.value) || 1)}
                  className="w-full px-3.5 py-2 rounded-xl bg-elevated border border-border-subtle text-text-main focus:border-accent focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-bold text-status-complete">{t('vault.correctAnswers')}</label>
                <input
                  type="number"
                  min={0}
                  value={practiceCorrect}
                  onChange={(e) => setPracticeCorrect(Number(e.target.value) || 0)}
                  className="w-full px-3.5 py-2 rounded-xl bg-elevated border border-border-subtle text-status-complete font-bold focus:border-accent focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-bold text-status-missed">{t('vault.wrongAnswers')}</label>
                <input
                  type="number"
                  min={0}
                  value={practiceWrong}
                  onChange={(e) => setPracticeWrong(Number(e.target.value) || 0)}
                  className="w-full px-3.5 py-2 rounded-xl bg-elevated border border-border-subtle text-status-missed font-bold focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!practiceTopic.trim()}
              className="py-2.5 px-6 rounded-2xl bg-accent text-white font-extrabold text-xs shadow-md self-end flex items-center gap-2 transition-transform active:scale-95 disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{t('vault.addPracticeTitle')}</span>
            </button>
          </form>

          {/* Practice Logs List */}
          <div className="space-y-2">
            {practiceLogs.map((p) => {
              const netPct =
                p.total_questions > 0
                  ? Math.round(
                      (((p.correct_count * 3 - p.wrong_count) /
                        (p.total_questions * 3)) *
                        100) *
                        10
                    ) / 10
                  : 0;
              return (
                <div
                  key={p.id}
                  className="p-3.5 rounded-2xl bg-surface border border-border-subtle shadow-xs flex items-center justify-between text-xs"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="font-bold text-text-main">{p.topic}</span>
                    <span className="text-[10px] text-text-muted">
                      {p.civil_date} • {p.duration_minutes} {t('common.minute')}
                    </span>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 font-mono">
                      <span className="text-status-complete font-bold">
                        {p.correct_count} {t('vault.correctAnswers')}
                      </span>
                      <span>/</span>
                      <span className="text-status-missed font-bold">
                        {p.wrong_count} {t('vault.wrongAnswers')}
                      </span>
                      <span>/</span>
                      <span className="text-text-muted">
                        {p.blank_count} {t('vault.unansweredQuestions')}
                      </span>
                    </div>

                    <span className="px-2.5 py-1 rounded-lg bg-elevated font-extrabold text-accent">
                      {netPct}%
                    </span>

                    <button
                      type="button"
                      onClick={async () => {
                        await deletePracticeLogAction(p.id);
                        onRefresh();
                      }}
                      className="p-1 text-text-muted hover:text-status-missed"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
