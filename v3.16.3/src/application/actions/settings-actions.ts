// src/application/actions/settings-actions.ts
import { db } from '@/db/client';
import { appPreferences, categories, examInstitutes } from '@/db/schema';
import { eq } from 'drizzle-orm';

export interface UpdatePreferencesInput {
  uiLocale?: 'fa' | 'en' | 'ar' | 'es';
  calendarSystem?: 'gregorian' | 'persian' | 'hijri';
  hijriOffset?: number;
  reducedMotion?: number;
  bringToFrontOnBreak?: number;
  theme?: 'light' | 'dark' | 'sepia' | 'oled' | 'system';
  dayRolloverHour?: number;
}

export async function updatePreferencesAction(input: UpdatePreferencesInput) {
  const now = new Date().toISOString();

  await db
    .update(appPreferences)
    .set({
      ...input,
      updatedAt: now,
    })
    .where(eq(appPreferences.id, 1));

  return { success: true };
}

export async function updateInstituteCeilingAction(instituteId: string, ceilingTaraz: number) {
  await db
    .update(examInstitutes)
    .set({ ceilingTaraz })
    .where(eq(examInstitutes.id, instituteId));

  return { success: true };
}

export async function createCategoryAction(name: string, colorHex: string = '#2563EB', iconName: string = 'Folder') {
  if (!name.trim()) return { success: false, error: 'ERR_INVALID_INPUT' };

  const slug = name.toLowerCase().replace(/\s+/g, '-');
  const now = new Date().toISOString();
  const id = `cat_${Date.now()}`;

  await db.insert(categories).values({
    id,
    name: name.trim(),
    slug,
    colorHex,
    iconName,
    sortOrder: 10,
    isArchived: 0,
    createdAt: now,
    updatedAt: now,
  });

  return { success: true, id };
}

export async function updateThemeAction(theme: 'light' | 'dark' | 'sepia' | 'oled' | 'system') {
  const now = new Date().toISOString();
  await db
    .update(appPreferences)
    .set({ theme, updatedAt: now })
    .where(eq(appPreferences.id, 1));
  return { success: true };
}

