import { Info } from 'lucide-react';
import { useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import type { HighlightedPhrase, RiskLevel, UILanguage } from '../../types/satyacheck';

const TAP_HINT: Record<UILanguage, (n: number) => string> = {
  en: (n) => `Hover or tap any highlighted phrase (${n} flagged) to see why it was flagged.`,
  hi: (n) => `कारण देखने के लिए किसी भी हाइलाइट वाक्यांश (${n} चिह्नित) पर टैप या होवर करें।`,
  mr: (n) => `कारण पाहण्यासाठी हायलाइट केलेल्या वाक्यावर (${n} चिन्हांकित) टॅप किंवा होव्हर करा.`,
};

interface HighlightedTextProps {
  text: string;
  phrases: HighlightedPhrase[];
  riskLevel: RiskLevel;
}

interface TextSegment {
  value: string;
  phrase?: HighlightedPhrase;
}

function splitByPhrases(text: string, phrases: HighlightedPhrase[]): TextSegment[] {
  if (!phrases.length) return [{ value: text }];

  const escaped = phrases
    .map((p) => p.text.trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

  if (!escaped.length) return [{ value: text }];

  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);

  return parts
    .filter((part) => part.length > 0)
    .map((part) => {
      const matched = phrases.find((p) => p.text.toLowerCase() === part.toLowerCase());
      return matched ? { value: part, phrase: matched } : { value: part };
    });
}

export function HighlightedText({ text, phrases, riskLevel }: HighlightedTextProps) {
  const [activePhrase, setActivePhrase] = useState<HighlightedPhrase | null>(null);
  const uiLanguage = useAppStore((s) => s.uiLanguage);
  const segments = splitByPhrases(text, phrases);

  const highlightStyle =
    riskLevel === 'Low'
      ? 'bg-emerald-100 dark:bg-emerald-500/25 border-b-2 border-emerald-500 text-emerald-950 dark:text-emerald-100'
      : riskLevel === 'Medium'
        ? 'bg-amber-100 dark:bg-amber-500/25 border-b-2 border-amber-500 text-amber-950 dark:text-amber-100'
        : 'bg-rose-100 dark:bg-rose-500/25 border-b-2 border-rose-500 text-rose-950 dark:text-rose-100';

  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-white/85 dark:bg-slate-950/75 border border-slate-200/80 dark:border-white/10 p-4 text-sm sm:text-[15px] leading-relaxed text-slate-800 dark:text-slate-100 shadow-inner">
        {segments.map((seg, idx) =>
          seg.phrase ? (
            <button
              key={`${seg.value}-${idx}`}
              type="button"
              onClick={() =>
                setActivePhrase((prev) =>
                  prev?.text === seg.phrase?.text ? null : seg.phrase ?? null
                )
              }
              onMouseEnter={() => setActivePhrase(seg.phrase ?? null)}
              onFocus={() => setActivePhrase(seg.phrase ?? null)}
              className={`inline rounded px-1.5 py-0.5 mx-0.5 transition-all cursor-pointer text-left font-medium ${highlightStyle} hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500`}
              title={seg.phrase.reason}
            >
              {seg.value}
            </button>
          ) : (
            <span key={idx}>{seg.value}</span>
          )
        )}
      </div>

      {phrases.length > 0 && (
        <div className="rounded-xl bg-sky-50/90 dark:bg-sky-500/10 border border-sky-200/80 dark:border-sky-400/25 px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-200 flex items-start gap-2.5">
          <Info className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            {activePhrase ? (
              <>
                <span className="font-semibold text-slate-900 dark:text-white">
                  “{activePhrase.text}”:{' '}
                </span>
                <span>{activePhrase.reason}</span>
              </>
            ) : (
              <span>{TAP_HINT[uiLanguage](phrases.length)}</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
