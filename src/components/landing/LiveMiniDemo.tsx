import { ExternalLink, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { LANDING_SECTION_COPY } from '../../i18n/landingCopy';
import { UI_COPY } from '../../i18n/uiCopy';
import { analyzeSubmission, SAMPLE_FORWARDS } from '../../services/analysisService';
import { useAppStore } from '../../store/useAppStore';
import type { AnalysisResult } from '../../types/satyacheck';
import { GlassCard } from '../ui/GlassCard';
import { HighlightedText } from '../ui/HighlightedText';
import { MagneticButton } from '../ui/MagneticButton';
import { RiskGauge } from '../ui/RiskGauge';
import { ExplainablePanel } from '../app/ExplainablePanel';
import { HumanProofSection } from '../app/HumanProofSection';

export function LiveMiniDemo() {
  const uiLanguage = useAppStore((s) => s.uiLanguage);
  const lCopy = UI_COPY[uiLanguage].landing;
  const rCopy = UI_COPY[uiLanguage].result;
  const secCopy = LANDING_SECTION_COPY[uiLanguage];
  const [text, setText] = useState(SAMPLE_FORWARDS[0].text);
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState('');
  const [result, setResult] = useState<AnalysisResult | null>(null);

  const handleCheck = async () => {
    if (!text.trim()) return;
    setLoading(true);
    try {
      const res = await analyzeSubmission({ modality: 'text', text, uiLanguage }, setStage);
      setResult(res);
    } finally {
      setLoading(false);
      setStage('');
    }
  };

  return (
    <section id="live-demo" className="py-14 sm:py-20 px-4 sm:px-6 max-w-5xl mx-auto">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-sky-600 dark:text-sky-400 mb-2">
          {lCopy.demoEyebrow}
        </p>
        <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-950 dark:text-white">
          {lCopy.demoTitle}
        </h2>
        <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400">
          {lCopy.demoSub}
        </p>
      </div>

      <GlassCard strong className="p-5 sm:p-8">
        <div className="flex flex-wrap gap-2 mb-4">
          {SAMPLE_FORWARDS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => {
                setText(sample.text);
                setResult(null);
              }}
              className={`min-h-[38px] rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-all cursor-pointer ${
                text === sample.text
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 border-slate-900 dark:border-white shadow-sm'
                  : 'bg-white/80 dark:bg-white/10 border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-white/15'
              }`}
            >
              {sample.label}
            </button>
          ))}
        </div>

        <label htmlFor="landing-demo-textarea" className="sr-only">
          Paste a forwarded message
        </label>
        <textarea
          id="landing-demo-textarea"
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={secCopy.demoPlaceholder}
          className="w-full rounded-2xl bg-white/95 dark:bg-slate-950/75 border border-slate-200 dark:border-white/15 p-4 text-sm sm:text-base text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-sky-500 focus:outline-none resize-y shadow-inner"
        />

        <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {secCopy.demoLanguageNote}
          </p>
          <MagneticButton
            variant="primary"
            onClick={handleCheck}
            disabled={loading || !text.trim()}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                {stage || lCopy.demoChecking}
              </>
            ) : (
              lCopy.demoCheckBtn
            )}
          </MagneticButton>
        </div>

        {result && (
          <div className="mt-7 pt-7 border-t border-slate-200/80 dark:border-white/10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 flex justify-center">
              <RiskGauge
                score={result.riskScore}
                level={result.riskLevel}
                confidence={result.confidence}
                size={156}
              />
            </div>
            <div className="lg:col-span-8 space-y-4 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-slate-100 dark:bg-white/10 border border-slate-200 dark:border-white/15 px-3 py-1 text-slate-700 dark:text-slate-200">
                  {secCopy.demoDetected} <strong>{result.language}</strong>
                </span>
                <span className="rounded-full bg-sky-50 dark:bg-sky-500/15 border border-sky-200 dark:border-sky-400/30 px-2.5 py-0.5 text-[11px] font-medium text-sky-700 dark:text-sky-300">
                  {result.engineSource === 'fastapi-ml' ? rCopy.fastApiBadge : rCopy.localEngineBadge}
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  {secCopy.demoRiskDisclaimer}
                </span>
              </div>

              <HighlightedText
                text={result.originalText}
                phrases={result.highlightedPhrases}
                riskLevel={result.riskLevel}
              />

              <HumanProofSection result={result} />

              <ExplainablePanel result={result} compact />

              {result.matchedFactCheck && (
                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-400/30 p-3.5 text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-emerald-800 dark:text-emerald-300">
                      {secCopy.demoMatchedLabel} {result.matchedFactCheck.source}
                    </p>
                    <p className="text-slate-700 dark:text-slate-200 mt-0.5 overflow-wrap-anywhere">
                      {result.matchedFactCheck.verdict}
                    </p>
                  </div>
                  <a
                    href={result.matchedFactCheck.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 dark:text-sky-300 hover:underline shrink-0"
                  >
                    {secCopy.demoSourceLabel} <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}
            </div>
          </div>
        )}
      </GlassCard>
    </section>
  );
}
