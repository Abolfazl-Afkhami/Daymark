import { useMemo } from 'react';
import { ArrowRight, Github, Linkedin, Quote, Send, ShieldCheck } from 'lucide-react';
import { DISCIPLINE_QUOTES } from '@/domain/quotes/discipline-quotes';
import { openExternalUrl } from '@/infrastructure/platform/tauri-bridge';
import { useI18n } from '@/i18n';

interface StartupModalProps {
  onClose: () => void;
}

export function StartupModal({ onClose }: StartupModalProps) {
  const { locale, t } = useI18n();

  const quote = useMemo(() => {
    const idx = Math.floor(Math.random() * DISCIPLINE_QUOTES.length);
    return DISCIPLINE_QUOTES[idx] ?? DISCIPLINE_QUOTES[0]!;
  }, []);

  const quoteText = quote.quote[locale] || quote.quote.en;
  const authorText = quote.author[locale] || quote.author.en;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.startup.quoteTitle}
      className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl bg-surface border border-border-strong shadow-modal p-6 md:p-7 flex flex-col gap-5">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-display font-extrabold text-xl shadow-md">
              D
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold tracking-tight text-text-main">
                Daymark v4.1.0
              </h2>
              <p className="text-xs text-text-muted">{t.nav.brandSubtitle}</p>
            </div>
          </div>
        </div>

        {/* Discipline Quote */}
        <div className="p-4 rounded-xl bg-elevated/70 border border-border-subtle flex flex-col gap-3">
          <div className="flex items-center gap-2 text-accent text-xs font-bold uppercase tracking-wider">
            <Quote className="w-4 h-4" />
            <span>{t.startup.quoteTitle}</span>
          </div>
          <p className="font-display text-sm font-semibold text-text-main leading-relaxed">
            «{quoteText}»
          </p>
          <div className="text-xs font-bold text-text-muted self-end">— {authorText}</div>
        </div>

        {/* Privacy Statement */}
        <div className="p-4 rounded-xl bg-status-complete/10 border border-status-complete/25 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-status-complete shrink-0 mt-0.5" />
          <div className="flex flex-col gap-1 text-xs">
            <span className="font-bold text-text-main">{t.startup.privacyTitle}</span>
            <p className="text-text-muted leading-relaxed">{t.startup.privacyStatement}</p>
          </div>
        </div>

        {/* Developer Links */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-text-muted">{t.settings.devCardTitle}</span>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => void openExternalUrl('https://github.com/Abolfazl-Afkhami/')}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-elevated hover:bg-accent-soft text-text-main text-xs font-semibold border border-border-subtle transition-colors"
            >
              <Github className="w-4 h-4" />
              <span>{t.settings.githubBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => void openExternalUrl('https://t.me/Afkhami_AI')}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-elevated hover:bg-accent-soft text-text-main text-xs font-semibold border border-border-subtle transition-colors"
            >
              <Send className="w-4 h-4 text-sky-500" />
              <span>{t.settings.telegramBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => void openExternalUrl('https://linkedin.com/in/abolfazl-afkhami')}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-elevated hover:bg-accent-soft text-text-main text-xs font-semibold border border-border-subtle transition-colors"
            >
              <Linkedin className="w-4 h-4 text-blue-500" />
              <span>{t.settings.linkedinBtn}</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-3 px-4 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
        >
          <span>{t.startup.continueApp}</span>
          <ArrowRight className="w-4 h-4 rtl:rotate-180" />
        </button>
      </div>
    </div>
  );
}
