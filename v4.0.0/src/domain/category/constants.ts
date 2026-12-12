export const SYSTEM_CATEGORY_IDS = new Set<string>([
  'cat_academic',
  'cat_ai',
  'cat_programming',
  'cat_personal',
]);

export function isSystemCategory(categoryId: string): boolean {
  return SYSTEM_CATEGORY_IDS.has(categoryId);
}

export const DEFAULT_INSTITUTES = [
  { id: 'ghalamchi', nameKey: 'institute.ghalamchi', ceilingTaraz: 8283 },
  { id: 'maze', nameKey: 'institute.maze', ceilingTaraz: 13400 },
  { id: 'classino', nameKey: 'institute.classino', ceilingTaraz: 10000 },
  { id: 'kheilisabz', nameKey: 'institute.kheilisabz', ceilingTaraz: 10000 },
  { id: 'gaj', nameKey: 'institute.gaj', ceilingTaraz: 10000 },
  { id: 'gozine2', nameKey: 'institute.gozine2', ceilingTaraz: 10000 },
  { id: 'sanjesh', nameKey: 'institute.sanjesh', ceilingTaraz: 10000 },
] as const;
