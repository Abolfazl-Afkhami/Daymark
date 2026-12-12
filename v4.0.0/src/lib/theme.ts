export type ThemeMode = 'light' | 'dark' | 'sepia' | 'oled' | 'system';

export function resolveThemeMode(mode: ThemeMode): Exclude<ThemeMode, 'system'> {
  if (mode !== 'system') return mode;
  if (typeof window === 'undefined') return 'dark';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyThemeImmediately(mode: ThemeMode): Exclude<ThemeMode, 'system'> {
  const resolved = resolveThemeMode(mode);
  if (typeof window === 'undefined') return resolved;

  try {
    window.localStorage.setItem('daymark_theme', mode);
  } catch {
    // ignore
  }

  const root = document.documentElement;
  root.setAttribute('data-theme', resolved);
  if (resolved === 'dark' || resolved === 'oled') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  return resolved;
}

export function applyReducedMotion(reduced: boolean): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-reduced-motion', reduced ? 'true' : 'false');
}
