// src/components/modals/StartupModal.tsx
import React, { useState, useEffect } from 'react';
import { openUrl } from '@tauri-apps/plugin-opener';
import { DISCIPLINE_QUOTES, DisciplineQuote } from '@/domain/quotes/discipline-quotes';
import { useI18n } from '@/lib/i18n';
import { ShieldCheck, Github, Send, Linkedin, ArrowRight, Quote } from 'lucide-react';

interface StartupModalProps {
  isOpen?: boolean;
  onClose: () => void;
}

export function StartupModal({ isOpen = true, onClose }: StartupModalProps) {
  const { locale, t } = useI18n();
  const [quote, setQuote] = useState<DisciplineQuote>(() => {
    const randomIndex = Math.floor(Math.random() * DISCIPLINE_QUOTES.length);
    return DISCIPLINE_QUOTES[randomIndex] || DISCIPLINE_QUOTES[0]!;
  });

  useEffect(() => {
    // Pick a truly random quote from the 50 quotes every time modal is triggered
    const randomIndex = Math.floor(Math.random() * DISCIPLINE_QUOTES.length);
    setQuote(DISCIPLINE_QUOTES[randomIndex] || DISCIPLINE_QUOTES[0]!);
  }, [isOpen]);

  const handleOpenLink = async (url: string) => {
    try {
      await openUrl(url);
    } catch (e) {
      console.error('Failed to open link:', e);
    }
  };

  const currentQuoteText = quote.quote[locale] || quote.quote.fa;
  const currentAuthorText = quote.author[locale] || quote.author.fa;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl bg-surface border border-border-subtle shadow-2xl p-6 md:p-8 flex flex-col gap-6">
        {/* Header with App Logo & Title */}
        <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center text-white font-black text-xl shadow-md">
              D
            </div>
            <div>
              <h2 className="text-lg font-black tracking-tight text-text-main">
                Daymark
              </h2>
              <p className="text-xs text-text-muted">{t('nav.brandSubtitle')}</p>
            </div>
          </div>
        </div>

        {/* Section 1: Personal Discipline Quote */}
        <div className="relative p-4 rounded-xl bg-elevated/70 border border-border-subtle/60 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-accent text-xs font-bold uppercase tracking-wider">
            <Quote className="w-4 h-4" />
            <span>{t('startup.quoteTitle')}</span>
          </div>
          <p className="text-sm font-medium text-text-main leading-relaxed italic">
            «{currentQuoteText}»
          </p>
          <div className="text-xs font-bold text-text-muted self-end">
            — {currentAuthorText}
          </div>
        </div>

        {/* Section 2: 100% Offline Privacy Statement */}
        <div className="p-4 rounded-xl bg-status-complete/10 border border-status-complete/30 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-status-complete shrink-0 mt-0.5" />
          <div className="flex flex-col gap-1 text-xs">
            <span className="font-bold text-text-main">{t('startup.privacyTitle')}</span>
            <p className="text-text-muted leading-relaxed">
              {t('startup.privacyStatement')}
            </p>
          </div>
        </div>

        {/* Section 3: Connect & Support Buttons */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-text-muted">
            {t('settings.devCardTitle')}
          </span>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleOpenLink('https://github.com/Abolfazl-Afkhami/')}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-elevated hover:bg-elevated/80 text-text-main text-xs font-semibold border border-border-subtle transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <Github className="w-4 h-4" />
              <span>GitHub</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenLink('https://t.me/Afkhami_AI')}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-elevated hover:bg-elevated/80 text-text-main text-xs font-semibold border border-border-subtle transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <Send className="w-4 h-4 text-sky-500" />
              <span>Telegram</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenLink('https://linkedin.com/in/abolfazl-afkhami')}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-elevated hover:bg-elevated/80 text-text-main text-xs font-semibold border border-border-subtle transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <Linkedin className="w-4 h-4 text-blue-600" />
              <span>LinkedIn</span>
            </button>
          </div>
        </div>

        {/* Action Button: Enter Application */}
        <button
          type="button"
          onClick={onClose}
          className="w-full mt-2 py-3 px-4 rounded-xl bg-accent hover:opacity-95 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-transform active:scale-[0.99]"
        >
          <span>{t('startup.continueApp')}</span>
          <ArrowRight className="w-4 h-4 rtl:rotate-180" />
        </button>
      </div>
    </div>
  );
}
