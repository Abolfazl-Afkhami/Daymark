import { daymarkRepository } from '@/infrastructure/repositories/daymark-repository';
import { AppError } from '@/application/errors/app-error';
import { PreferencesUpdateSchema } from '@/application/validation/schemas';
import { SYSTEM_CATEGORY_IDS } from '@/domain/category/constants';
import type { AppPreferencesRow, CategoryRow, ExamInstituteRow } from '@/infrastructure/db/schema';
import type { z } from 'zod';

export type PreferencesUpdateInput = z.infer<typeof PreferencesUpdateSchema>;

export const preferencesService = {
  async getPreferences(): Promise<AppPreferencesRow> {
    return daymarkRepository.getPreferences();
  },

  async updatePreferences(input: PreferencesUpdateInput): Promise<AppPreferencesRow> {
    const parsed = PreferencesUpdateSchema.safeParse(input);
    if (!parsed.success) {
      throw new AppError('ERR_INVALID_INPUT', parsed.error.message);
    }
    return daymarkRepository.updatePreferences(parsed.data);
  },

  async markOnboardingCompleted(completed: boolean): Promise<AppPreferencesRow> {
    return daymarkRepository.updatePreferences({ onboardingCompleted: completed ? 1 : 0 });
  },

  async listCategories(): Promise<CategoryRow[]> {
    return daymarkRepository.listCategories();
  },

  async createCategory(name: string, colorHex: string, iconName = 'Folder'): Promise<CategoryRow> {
    const cleanName = name.trim();
    if (!cleanName) throw new AppError('ERR_INVALID_INPUT', 'Category name is required');
    const baseSlug = cleanName
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s-]/gu, '')
      .replace(/\s+/g, '-')
      .slice(0, 48);
    const slug = `${baseSlug || 'area'}-${Date.now().toString(36)}`;
    return daymarkRepository.createCategory({ name: cleanName, slug, colorHex, iconName });
  },

  async deleteCategory(categoryId: string, fallbackCategoryId = 'cat_personal'): Promise<void> {
    if (SYSTEM_CATEGORY_IDS.has(categoryId)) {
      throw new AppError('ERR_CANNOT_DELETE_SYSTEM_CATEGORY');
    }
    const safeFallback =
      SYSTEM_CATEGORY_IDS.has(fallbackCategoryId) && fallbackCategoryId !== categoryId
        ? fallbackCategoryId
        : 'cat_personal';
    await daymarkRepository.deleteCategoryReassign(categoryId, safeFallback);
  },

  async listExamInstitutes(): Promise<ExamInstituteRow[]> {
    return daymarkRepository.listExamInstitutes();
  },

  async updateInstituteCeiling(instituteId: string, ceilingTaraz: number): Promise<void> {
    if (!Number.isFinite(ceilingTaraz) || ceilingTaraz < 100 || ceilingTaraz > 100_000) {
      throw new AppError('ERR_INVALID_INPUT', 'Ceiling taraz must be between 100 and 100000');
    }
    await daymarkRepository.updateInstituteCeiling(instituteId, Math.round(ceilingTaraz));
  },

  async createCustomInstitute(name: string, ceilingTaraz: number): Promise<ExamInstituteRow> {
    if (!name.trim() || !Number.isFinite(ceilingTaraz) || ceilingTaraz < 100) {
      throw new AppError('ERR_INVALID_INPUT');
    }
    return daymarkRepository.createCustomInstitute(name.trim(), Math.round(ceilingTaraz));
  },

  async deleteCustomInstitute(instituteId: string): Promise<void> {
    await daymarkRepository.deleteCustomInstitute(instituteId);
  },
};
