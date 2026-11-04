// src/lib/i18n/provider.tsx
import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import { Locale, TranslationDictionary } from './types';
import { fa } from './fa';
import { en } from './en';
import { ar } from './ar';
import { es } from './es';

const DICTIONARIES: Record<Locale, TranslationDictionary> = {
  fa,
  en,
  ar,
  es,
};

export type I18nTranslate = TranslationDictionary & ((keyPath: string, fallback?: string) => string);

interface I18nContextValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  dir: 'rtl' | 'ltr';
  dict: TranslationDictionary;
  t: I18nTranslate;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export const I18nProvider: React.FC<{
  initialLocale?: Locale;
  children: React.ReactNode;
}> = ({ initialLocale = 'fa', children }) => {
  const [locale, setLocaleState] = useState<Locale>(() => {
    const saved = typeof window !== 'undefined' ? (localStorage.getItem('daymark_locale') as Locale) : null;
    return saved && ['fa', 'en', 'ar', 'es'].includes(saved) ? saved : initialLocale;
  });

  const dir: 'rtl' | 'ltr' = locale === 'fa' || locale === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
      document.documentElement.dir = dir;
    }
  }, [locale, dir]);

  const setLocale = (l: Locale) => {
    setLocaleState(l);
    if (typeof window !== 'undefined') {
      localStorage.setItem('daymark_locale', l);
    }
  };

  const dict = DICTIONARIES[locale] ?? fa;

  const t = useMemo(() => {
    const translateFn = (keyPath: string, fallback?: string): string => {
      const parts = keyPath.split('.');
      let current: any = dict;
      for (const p of parts) {
        if (current && typeof current === 'object' && p in current) {
          current = current[p];
        } else {
          return fallback ?? keyPath;
        }
      }
      return typeof current === 'string' ? current : (fallback ?? keyPath);
    };

    return new Proxy(translateFn, {
      get(target, prop, receiver) {
        if (prop in dict) {
          return (dict as any)[prop];
        }
        return Reflect.get(target, prop, receiver);
      },
    }) as I18nTranslate;
  }, [dict]);

  return (
    <I18nContext.Provider value={{ locale, setLocale, dir, dict, t }}>
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    const dict = fa;
    const translateFn = (keyPath: string, fallback?: string): string => fallback ?? keyPath;
    const t = new Proxy(translateFn, {
      get(target, prop, receiver) {
        if (prop in dict) return (dict as any)[prop];
        return Reflect.get(target, prop, receiver);
      },
    }) as I18nTranslate;
    return {
      locale: 'fa',
      setLocale: () => {},
      dir: 'rtl',
      dict,
      t,
    };
  }
  return ctx;
}
