import { z } from 'zod';

export const CivilDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD');

export const LocaleSchema = z.enum(['fa', 'en', 'ar', 'es']);
export const CalendarSystemSchema = z.enum(['persian', 'gregorian', 'hijri']);
export const ThemeModeSchema = z.enum(['light', 'dark', 'sepia', 'oled', 'system']);

export const PreferencesUpdateSchema = z.object({
  uiLocale: LocaleSchema.optional(),
  calendarSystem: CalendarSystemSchema.optional(),
  numeralSystem: z.enum(['latn', 'arabext']).optional(),
  timeZone: z.string().min(1).optional(),
  weekStartDay: z.number().int().min(0).max(6).optional(),
  dayRolloverHour: z.number().int().min(0).max(6).optional(),
  theme: ThemeModeSchema.optional(),
  hijriOffset: z.number().int().min(-2).max(2).optional(),
  reducedMotion: z.union([z.literal(0), z.literal(1)]).optional(),
  bringToFrontOnBreak: z.union([z.literal(0), z.literal(1)]).optional(),
  onboardingCompleted: z.union([z.literal(0), z.literal(1)]).optional(),
  showStartupQuote: z.union([z.literal(0), z.literal(1)]).optional(),
});

export const CreateHabitSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(400).optional().nullable(),
  categoryId: z.string().min(1),
  habitType: z.enum(['BINARY', 'QUANTITATIVE']),
  scheduleType: z.enum(['DAILY', 'WEEKDAYS', 'WEEKLY_TARGET', 'INTERVAL']),
  weekdaysMask: z.number().int().min(1).max(127).optional().nullable(),
  weeklyTargetCount: z.number().int().min(1).max(7).optional().nullable(),
  intervalDays: z.number().int().min(2).max(365).optional().nullable(),
  targetValue: z.number().positive().optional().nullable(),
  targetUnit: z.string().trim().max(40).optional().nullable(),
  startDate: CivilDateSchema.optional(),
});

export const CreateGoalSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(500).optional().nullable(),
  categoryId: z.string().min(1),
  targetValue: z.number().positive(),
  unit: z.string().trim().min(1).max(40),
  progressSource: z
    .enum(['MANUAL', 'HABIT_SUM', 'SESSION_DURATION', 'SESSION_QUESTIONS', 'PROJECT_TASKS'])
    .default('MANUAL'),
  linkedHabitId: z.string().optional().nullable(),
  linkedSessionType: z.string().optional().nullable(),
  startDate: CivilDateSchema.optional(),
  deadlineDate: CivilDateSchema.optional().nullable(),
});

export const CreateProjectSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(600).optional().nullable(),
  categoryId: z.string().min(1),
  goalId: z.string().optional().nullable(),
  deadlineDate: CivilDateSchema.optional().nullable(),
});

export const CreateTaskSchema = z.object({
  projectId: z.string().optional().nullable(),
  goalId: z.string().optional().nullable(),
  categoryId: z.string().optional().nullable(),
  title: z.string().trim().min(1).max(200),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).default('MEDIUM'),
  dueDate: CivilDateSchema.optional().nullable(),
  scheduledDate: CivilDateSchema.optional().nullable(),
});

export const LogSessionSchema = z.object({
  categoryId: z.string().min(1),
  projectId: z.string().optional().nullable(),
  goalId: z.string().optional().nullable(),
  subjectTag: z.string().trim().max(80).optional().nullable(),
  sessionType: z
    .enum(['STUDY', 'PRACTICE_QUESTIONS', 'ERROR_REVIEW', 'CODING', 'RESEARCH', 'MOCK_EXAM'])
    .default('STUDY'),
  mode: z.enum(['stopwatch', 'timer']).default('stopwatch'),
  sessionDate: CivilDateSchema,
  startTimeUtc: z.string().min(10),
  endTimeUtc: z.string().min(10),
  timeZone: z.string().min(1).default('Asia/Tehran'),
  breakSeconds: z.number().int().min(0).default(0),
  resumeNote: z.string().trim().max(500).optional().nullable(),
  questionsCompleted: z.number().int().min(0).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const CreateNoteSchema = z.object({
  title: z.string().trim().min(1).max(160),
  content: z.string().trim().min(1),
  language: z.string().default('markdown'),
  tags: z.array(z.string().trim().min(1)).default([]),
  areaId: z.string().optional().nullable(),
  civilDate: CivilDateSchema,
});

export const CreatePracticeLogSchema = z.object({
  areaId: z.string().optional().nullable(),
  goalId: z.string().optional().nullable(),
  topic: z.string().trim().min(1).max(160),
  totalQuestions: z.number().int().min(1),
  correctCount: z.number().int().min(0),
  wrongCount: z.number().int().min(0),
  durationMinutes: z.number().int().min(1),
  civilDate: CivilDateSchema,
  timeZone: z.string().min(1).default('Asia/Tehran'),
});

export const MockExamSubjectInputSchema = z.object({
  areaId: z.string().optional().nullable(),
  subjectName: z.string().trim().min(1).max(120),
  coefficient: z.number().int().min(1).default(1),
  totalQuestions: z.number().int().min(1),
  correctCount: z.number().int().min(0),
  wrongCount: z.number().int().min(0),
  subjectTaraz: z.number().int().min(0).optional().nullable(),
});

export const CreateMockExamSchema = z.object({
  title: z.string().trim().min(1).max(160),
  organization: z.string().trim().min(1),
  examDate: CivilDateSchema,
  totalTaraz: z.number().int().min(0).optional().nullable(),
  ceilingTaraz: z.number().int().min(1),
  rankCity: z.number().int().min(1).optional().nullable(),
  rankCountry: z.number().int().min(1).optional().nullable(),
  durationMinutes: z.number().int().min(0).default(0),
  notes: z.string().trim().max(1000).optional().nullable(),
  subjects: z.array(MockExamSubjectInputSchema).default([]),
});
