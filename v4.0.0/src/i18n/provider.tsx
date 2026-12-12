import React, { createContext, useContext, useLayoutEffect, useMemo, useState, useCallback } from 'react';
import { DirectionProvider } from '@radix-ui/react-direction';
import type { Locale, ScriptFamily, TranslationDictionary } from './types';
import { fa } from './locales/fa';
import { en } from './locales/en';
import { ar } from './locales/ar';
import { es } from './locales/es';

const DICTIONARIES: Record<Locale, TranslationDictionary> = { fa, en, ar, es };

export type I18nTranslate = TranslationDictionary &
  ((keyPath: string, fallback?: string) => string);

interface I18nContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  dir: 'rtl' | 'ltr';
  script: ScriptFamily;
  dict: TranslationDictionary;
  t: I18nTranslate;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function getDirectionForLocale(locale: Locale): 'rtl' | 'ltr' {
  return locale === 'fa' || locale === 'ar' ? 'rtl' : 'ltr';
}

export function getScriptForLocale(locale: Locale): ScriptFamily {
  if (locale === 'fa') return 'fa';
  if (locale === 'ar') return 'ar';
  return 'latin';
}

export function applyLocaleToDocument(locale: Locale): void {
  if (typeof document === 'undefined') return;
  const dir = getDirectionForLocale(locale);
  const script = getScriptForLocale(locale);
  document.documentElement.lang = locale;
  document.documentElement.dir = dir;
  document.documentElement.setAttribute('data-script', script);
}

export function createTranslateProxy(dict: TranslationDictionary): I18nTranslate {
  const translateFn = (keyPath: string, fallback?: string): string => {
    const parts = keyPath.split('.');
    let current: unknown = dict;
    for (const p of parts) {
      if (current && typeof current === 'object' && p in current) {
        current = (current as Record<string, unknown>)[p];
      } else {
        return fallback ?? keyPath;
      }
    }
    return typeof current === 'string' ? current : (fallback ?? keyPath);
  };

  return new Proxy(translateFn, {
    get(target, prop, receiver) {
      if (typeof prop === 'string' && prop in dict) {
        return (dict as unknown as Record<string, unknown>)[prop];
      }
      return Reflect.get(target, prop, receiver);
    },
  }) as I18nTranslate;
}

export const I18nProvider: React.FC<{
  initialLocale?: Locale;
  children: React.ReactNode;
}> = ({ initialLocale = 'fa', children }) => {
  const [locale, setLocaleState] = useState<Locale>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('daymark_locale');
      if (saved === 'fa' || saved === 'en' || saved === 'ar' || saved === 'es') {
        return saved;
      }
    }
    return initialLocale;
  });

  const dir = getDirectionForLocale(locale);
  const script = getScriptForLocale(locale);

  // Synchronous layout effect prevents RTL/LTR or font-stack flash when switching languages
  useLayoutEffect(() => {
    applyLocaleToDocument(locale);
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    applyLocaleToDocument(next);
    setLocaleState(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('daymark_locale', next);
      } catch {
        // ignore
      }
    }
  }, []);

  const dict = DICTIONARIES[locale] ?? fa;
  const t = useMemo(() => createTranslateProxy(dict), [dict]);

  const value = useMemo<I18nContextValue>(
    () => ({ locale, setLocale, dir, script, dict, t }),
    [locale, setLocale, dir, script, dict, t]
  );

  return (
    <I18nContext.Provider value={value}>
      {/* Mandatory Refinement #2: Synchronize Radix UI DirectionProvider with active RTL/LTR locale */}
      <DirectionProvider dir={dir}>{children}</DirectionProvider>
    </I18nContext.Provider>
  );
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    return {
      locale: 'fa',
      setLocale: () => {},
      dir: 'rtl',
      script: 'fa',
      dict: fa,
      t: createTranslateProxy(fa),
    };
  }
  return ctx;
}
