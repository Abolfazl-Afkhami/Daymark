import type {
  AppPreferencesRow,
  CategoryRow,
  ExamInstituteRow,
  GoalRow,
  HabitLogRow,
  HabitPausePeriodRow,
  HabitRow,
  HabitScheduleVersionRow,
  KnowledgeNoteRow,
  MockExamRow,
  MockExamSubjectRow,
  PracticeLogRow,
  ProjectRow,
  StudyReviewRow,
  StudySessionRow,
  TaskRow,
} from '@/infrastructure/db/schema';

export interface MemoryDatabase {
  appPreferences: AppPreferencesRow;
  categories: CategoryRow[];
  habits: HabitRow[];
  habitScheduleVersions: HabitScheduleVersionRow[];
  habitPausePeriods: HabitPausePeriodRow[];
  habitLogs: HabitLogRow[];
  goals: GoalRow[];
  projects: ProjectRow[];
  tasks: TaskRow[];
  studySessions: StudySessionRow[];
  studyReviews: StudyReviewRow[];
  practiceLogs: PracticeLogRow[];
  knowledgeNotes: KnowledgeNoteRow[];
  mockExams: MockExamRow[];
  mockExamSubjects: MockExamSubjectRow[];
  examInstitutes: ExamInstituteRow[];
}

const STORAGE_KEY = 'daymark_v4_browser_db';

export function createSeedMemoryDatabase(): MemoryDatabase {
  const now = new Date().toISOString();
  return {
    appPreferences: {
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
      updatedAt: now,
    },
    categories: [
      {
        id: 'cat_academic',
        name: 'مطالعات تحصیلی (Academic Studies)',
        slug: 'academic-studies',
        colorHex: '#4F46E5',
        iconName: 'GraduationCap',
        sortOrder: 1,
        isArchived: 0,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'cat_ai',
        name: 'مهندسی هوش مصنوعی (AI Engineering)',
        slug: 'ai-engineering',
        colorHex: '#7C3AED',
        iconName: 'Bot',
        sortOrder: 2,
        isArchived: 0,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'cat_programming',
        name: 'برنامه‌نویسی و توسعه (Programming & Dev)',
        slug: 'programming-dev',
        colorHex: '#0891B2',
        iconName: 'Code',
        sortOrder: 3,
        isArchived: 0,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'cat_personal',
        name: 'رشد و توسعه فردی (Personal Development)',
        slug: 'personal-development',
        colorHex: '#059669',
        iconName: 'Heart',
        sortOrder: 4,
        isArchived: 0,
        createdAt: now,
        updatedAt: now,
      },
    ],
    habits: [],
    habitScheduleVersions: [],
    habitPausePeriods: [],
    habitLogs: [],
    goals: [],
    projects: [],
    tasks: [],
    studySessions: [],
    studyReviews: [],
    practiceLogs: [],
    knowledgeNotes: [],
    mockExams: [],
    mockExamSubjects: [],
    examInstitutes: [
      { id: 'ghalamchi', nameKey: 'institute.ghalamchi', customName: null, ceilingTaraz: 8283, isSystem: 1 },
      { id: 'maze', nameKey: 'institute.maze', customName: null, ceilingTaraz: 13400, isSystem: 1 },
      { id: 'classino', nameKey: 'institute.classino', customName: null, ceilingTaraz: 10000, isSystem: 1 },
      { id: 'kheilisabz', nameKey: 'institute.kheilisabz', customName: null, ceilingTaraz: 10000, isSystem: 1 },
      { id: 'gaj', nameKey: 'institute.gaj', customName: null, ceilingTaraz: 10000, isSystem: 1 },
      { id: 'gozine2', nameKey: 'institute.gozine2', customName: null, ceilingTaraz: 10000, isSystem: 1 },
      { id: 'sanjesh', nameKey: 'institute.sanjesh', customName: null, ceilingTaraz: 10000, isSystem: 1 },
    ],
  };
}

let cachedDb: MemoryDatabase | null = null;

export function getBrowserDb(): MemoryDatabase {
  if (cachedDb) return cachedDb;
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<MemoryDatabase>;
        const seed = createSeedMemoryDatabase();
        cachedDb = {
          ...seed,
          ...parsed,
          appPreferences: { ...seed.appPreferences, ...(parsed.appPreferences ?? {}) },
        };
        return cachedDb;
      }
    } catch {
      // ignore corrupted browser preview cache
    }
  }
  cachedDb = createSeedMemoryDatabase();
  persistBrowserDb();
  return cachedDb;
}

export function persistBrowserDb(): void {
  if (!cachedDb || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cachedDb));
  } catch {
    // ignore storage quota errors
  }
}

export function resetBrowserDb(): void {
  cachedDb = createSeedMemoryDatabase();
  persistBrowserDb();
}
