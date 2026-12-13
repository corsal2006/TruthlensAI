import {
  AudioWaveform,
  BrainCircuit,
  Cpu,
  ExternalLink,
  Eye,
  Film,
  Globe,
  Languages,
  Lock,
  Mic,
  Newspaper,
  ScanText,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { TRANSLATIONS } from '../../i18n/translations';
import { UI_COPY } from '../../i18n/uiCopy';
import { useAppStore } from '../../store/useAppStore';
import type { AnalysisResult, EvidenceFactor } from '../../types/satyacheck';

interface ExplainablePanelProps {
  result: AnalysisResult;
  compact?: boolean;
}

function getCategoryIcon(category: EvidenceFactor['category']) {
  switch (category) {
    case 'neural':
      return BrainCircuit;
    case 'linguistic':
      return Languages;
    case 'fact-check':
      return ShieldCheck;
    case 'domain':
      return Globe;
    case 'live-http':
      return Lock;
    case 'visual':
      return Eye;
    case 'audio':
      return AudioWaveform;
    case 'temporal':
      return Film;
    case 'ocr':
      return ScanText;
    default:
      return Cpu;
  }
}

export function ExplainablePanel({ result, compact = false }: ExplainablePanelProps) {
  const uiLanguage = useAppStore((s) => s.uiLanguage);
  const t = TRANSLATIONS[uiLanguage].app.result;
  const rCopy = UI_COPY[uiLanguage].result;
  const factors = result.evidenceFactors ?? [];
  const tokens = result.tokenAttributions ?? [];
  const linkInfo = result.liveLinkInfo;
  const summary = result.modelSummary;
  const forensics = result.forensics;
  const liveVer = result.liveVerification;

  const hasAnyXai =
    factors.length > 0 ||
    tokens.length > 0 ||
    Boolean(linkInfo) ||
    Boolean(summary) ||
    Boolean(liveVer) ||
    Boolean(forensics?.audioTranscript);

  if (!hasAnyXai) return null;

  const maxTokenWeight = tokens.reduce((acc, item) => Math.max(acc, Math.abs(item.weight)), 0.01);

  return (
    <div className="space-y-4 min-w-0">
      {/* Model Provenance Header */}
      {summary && (
        <div className="rounded-2xl border border-[var(--gpt-border)] bg-slate-50/70 dark:bg-[#262626] p-4 space-y-2 min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-2.5">
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                <BrainCircuit className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.xaiTitle}</span>
              </div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white overflow-wrap-anywhere">
                {summary.primaryEngine}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 overflow-wrap-anywhere">
                <span className="font-semibold">{rCopy.decisionFusion}:</span> {summary.fusionFormula}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {typeof summary.inferenceMs === 'number' && (
                <span className="rounded-full bg-white dark:bg-[#1e1e1e] border border-[var(--gpt-border)] px-2.5 py-0.5 text-[11px] font-mono font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                  {summary.inferenceMs} ms
                </span>
              )}
              {summary.secondaryModels.slice(0, compact ? 2 : 4).map((m) => (
                <span
                  key={m}
                  className="rounded-full bg-sky-50 dark:bg-sky-500/15 border border-sky-200/80 dark:border-sky-400/25 px-2.5 py-0.5 text-[11px] font-medium text-sky-800 dark:text-sky-200 max-w-full truncate"
                >
                  {m}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Weighted Evidence Factor Cards */}
      {factors.length > 0 && (
        <div className="rounded-2xl border border-[var(--gpt-border)] bg-white dark:bg-[#1f1f1f] p-4 sm:p-5 space-y-3.5 min-w-0">
          <div>
            <h3 className="font-display text-sm sm:text-base font-semibold text-slate-950 dark:text-white">
              {t.evidenceTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.evidenceSubtitle}</p>
          </div>

          <div className={`grid grid-cols-1 ${compact ? 'gap-3' : 'md:grid-cols-2 gap-3'}`}>
            {factors.map((factor) => {
              const Icon = getCategoryIcon(factor.category);
              const impactBadge =
                factor.impact === 'increases_risk'
                  ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-200 border-rose-200 dark:border-rose-400/30'
                  : factor.impact === 'decreases_risk'
                    ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-200 border-emerald-200 dark:border-emerald-400/30'
                    : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/15';
              const impactLabel =
                factor.impact === 'increases_risk'
                  ? rCopy.plusRisk
                  : factor.impact === 'decreases_risk'
                    ? rCopy.minusReal
                    : rCopy.neutral;
              const barColor =
                factor.score >= 70
                  ? 'bg-rose-500'
                  : factor.score >= 35
                    ? 'bg-amber-500'
                    : 'bg-emerald-500';

              return (
                <div
                  key={factor.id}
                  className="rounded-xl bg-slate-50/80 dark:bg-[#272727] border border-[var(--gpt-border)] p-3.5 space-y-2.5 min-w-0"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="h-8 w-8 rounded-lg bg-white dark:bg-[#323232] border border-[var(--gpt-border)] flex items-center justify-center shrink-0">
                        <Icon className="h-4 w-4 text-sky-700 dark:text-sky-300" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-[13px] font-semibold text-slate-900 dark:text-white truncate">
                          {factor.name}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {rCopy.weightLabel} {Math.round(factor.weight * 100)}%
                          {factor.rawValue ? ` · ${factor.rawValue}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0 space-y-1">
                      <span className="block font-mono text-xs sm:text-sm font-bold text-slate-950 dark:text-white tabular-nums">
                        {factor.score}%
                      </span>
                      <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${impactBadge}`}>
                        {impactLabel}
                      </span>
                    </div>
                  </div>

                  <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                      style={{ width: `${factor.score}%` }}
                    />
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed overflow-wrap-anywhere">
                    {factor.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Signed Token / URL Segment Attribution Chart */}
      {tokens.length > 0 && (
        <div className="rounded-2xl border border-[var(--gpt-border)] bg-white dark:bg-[#1f1f1f] p-4 sm:p-5 space-y-3 min-w-0">
          <div>
            <h3 className="font-display text-sm sm:text-base font-semibold text-slate-950 dark:text-white">
              {t.tokenTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.tokenSubtitle}</p>
          </div>

          <div className="space-y-2">
            {tokens.slice(0, compact ? 5 : 8).map((item, idx) => {
              const pct = Math.min(100, Math.max(8, Math.round((Math.abs(item.weight) / maxTokenWeight) * 100)));
              const isRisk = item.direction === 'risk';
              return (
                <div
                  key={`${item.token}-${idx}`}
                  className="grid grid-cols-12 items-center gap-2 text-xs"
                >
                  <span
                    className="col-span-4 sm:col-span-3 font-mono font-semibold text-slate-800 dark:text-slate-100 truncate"
                    title={item.token}
                  >
                    {item.token}
                  </span>
                  <div className="col-span-6 sm:col-span-7 h-2 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isRisk ? 'bg-rose-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span
                    className={`col-span-2 text-right font-mono font-bold tabular-nums ${
                      isRisk ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {item.weight >= 0 ? `+${item.weight.toFixed(2)}` : item.weight.toFixed(2)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Live DNS & HTTP Inspection Card (Link Modality) */}
      {linkInfo && (
        <div className="rounded-2xl border border-[var(--gpt-border)] bg-white dark:bg-[#1f1f1f] p-4 sm:p-5 space-y-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm sm:text-base font-semibold text-slate-950 dark:text-white flex items-center gap-2">
              <Globe className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
              {t.liveDnsTitle}
            </h3>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                linkInfo.reachable
                  ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-400/30 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-50 dark:bg-amber-500/15 border-amber-200 dark:border-amber-400/30 text-amber-800 dark:text-amber-200'
              }`}
            >
              {linkInfo.reachable ? `HTTP ${linkInfo.httpStatus}` : rCopy.unreachableLabel}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="rounded-xl bg-slate-50 dark:bg-[#272727] border border-[var(--gpt-border)] p-3 min-w-0">
              <p className="text-slate-500 dark:text-slate-400 text-[11px]">{rCopy.targetHost}</p>
              <p className="font-mono font-semibold text-slate-900 dark:text-white truncate mt-0.5">
                {linkInfo.host || 'N/A'}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#272727] border border-[var(--gpt-border)] p-3 min-w-0">
              <p className="text-slate-500 dark:text-slate-400 text-[11px]">{rCopy.transport}</p>
              <p className="font-semibold text-slate-900 dark:text-white truncate mt-0.5">
                {linkInfo.tlsHttps ? 'HTTPS TLS' : 'Plain HTTP'}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#272727] border border-[var(--gpt-border)] p-3 min-w-0">
              <p className="text-slate-500 dark:text-slate-400 text-[11px]">{rCopy.redirects}</p>
              <p className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                {linkInfo.redirectCount}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#272727] border border-[var(--gpt-border)] p-3 min-w-0">
              <p className="text-slate-500 dark:text-slate-400 text-[11px]">{rCopy.credTrap}</p>
              <p className="font-semibold text-slate-900 dark:text-white truncate mt-0.5">
                {linkInfo.hasPasswordOrOtpForm ? rCopy.otpTrap : rCopy.noneDetected}
              </p>
            </div>
          </div>

          {linkInfo.pageTitle && (
            <p className="text-xs text-slate-700 dark:text-slate-300 overflow-wrap-anywhere">
              <span className="font-semibold">{rCopy.livePageTitle}:</span> {linkInfo.pageTitle}
            </p>
          )}
          {linkInfo.error && (
            <p className="inline-flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-300 overflow-wrap-anywhere">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {linkInfo.error}
            </p>
          )}
        </div>
      )}

      {/* Live Current-Events News & Groq AI Fact-Check Card */}
      {liveVer && (
        <div className="rounded-2xl border border-[var(--gpt-border)] bg-white dark:bg-[#1f1f1f] p-4 sm:p-5 space-y-3.5 min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <Newspaper className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
                <h3 className="font-display text-sm sm:text-base font-semibold text-slate-950 dark:text-white">
                  {t.liveNewsTitle}
                </h3>
              </div>
              {liveVer.claimExtracted && (
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed overflow-wrap-anywhere">
                  <span className="font-semibold text-slate-800 dark:text-slate-100">{rCopy.claimChecked}: </span>
                  {liveVer.claimExtracted}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border ${
                  (liveVer.aiRiskScore ?? result.riskScore) >= 60
                    ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30'
                    : (liveVer.aiRiskScore ?? result.riskScore) >= 35
                      ? 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30'
                      : 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                }`}
              >
                {(liveVer.aiRiskScore ?? result.riskScore) >= 60 ? (
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {liveVer.verdictLabel}
                {liveVer.aiRiskScore != null ? ` (${liveVer.aiRiskScore}%)` : ''}
              </span>
              {liveVer.model && (
                <span className="rounded-full bg-slate-100 dark:bg-[#2a2a2a] border border-[var(--gpt-border)] px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  {liveVer.model}
                </span>
              )}
            </div>
          </div>

          {liveVer.rationale && (
            <p className="text-xs sm:text-[13px] leading-relaxed text-slate-700 dark:text-slate-200 rounded-xl bg-slate-50 dark:bg-[#272727] border border-[var(--gpt-border)] p-3.5 overflow-wrap-anywhere">
              {liveVer.rationale}
            </p>
          )}

          {(liveVer.evidencePoints ?? []).length > 0 && (
            <div className="space-y-2 min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {rCopy.evidencePoints}
              </p>
              <div className="grid gap-2">
                {(liveVer.evidencePoints ?? []).map((ev, idx) => {
                  const badgeStyle =
                    ev.supports === 'risk'
                      ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25'
                      : ev.supports === 'credibility'
                        ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                        : 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25';
                  return (
                    <div
                      key={`${ev.supports}-${idx}`}
                      className="flex flex-wrap sm:flex-nowrap items-start gap-2 rounded-xl bg-slate-50 dark:bg-[#272727] border border-[var(--gpt-border)] px-3 py-2 text-xs text-slate-700 dark:text-slate-200 min-w-0"
                    >
                      <span
                        className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide border ${badgeStyle}`}
                      >
                        {ev.supports === 'risk'
                          ? rCopy.contradiction
                          : ev.supports === 'credibility'
                            ? rCopy.corroborated
                            : rCopy.context}
                      </span>
                      <span className="leading-relaxed min-w-0 overflow-wrap-anywhere">{ev.point}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {(liveVer.citedArticles ?? []).length > 0 && (
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {rCopy.retrievedNews} ({(liveVer.citedArticles ?? []).length})
                </p>
                {liveVer.queryUsed && (
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-full">
                    {rCopy.queryLabel} {liveVer.queryUsed}
                  </span>
                )}
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {(liveVer.citedArticles ?? []).map((art, idx) => (
                  <a
                    key={`${art.url}-${idx}`}
                    href={art.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex flex-col justify-between gap-1.5 rounded-xl bg-slate-50 dark:bg-[#272727] border border-[var(--gpt-border)] p-3 text-xs hover:border-sky-400/70 transition-colors min-w-0"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-slate-900 dark:text-white group-hover:text-sky-600 dark:group-hover:text-sky-400 line-clamp-2 leading-snug overflow-wrap-anywhere">
                        {art.title}
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-sky-500 mt-0.5" />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-slate-700 dark:text-slate-200">{art.source}</span>
                      {art.isFactChecker && (
                        <span className="rounded-full bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25 px-1.5 py-0.5 text-[10px] font-semibold">
                          IFCN Fact-Check
                        </span>
                      )}
                      {art.publishedAt && <span>· {art.publishedAt}</span>}
                    </div>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Extracted Telemetry & Raw Signals */}
      {forensics &&
        (forensics.ocrText ||
          forensics.audioTranscript ||
          typeof forensics.audioDurationSec === 'number' ||
          typeof forensics.elaHotspotRatio === 'number' ||
          typeof forensics.videoFramesSampled === 'number') && (
          <div className="rounded-2xl border border-[var(--gpt-border)] bg-white dark:bg-[#1f1f1f] p-4 sm:p-5 space-y-3 min-w-0">
            <h3 className="font-display text-sm sm:text-base font-semibold text-slate-950 dark:text-white">
              {t.extractedSignalsTitle}
            </h3>
            <div className="flex flex-wrap gap-2 text-xs">
              {typeof forensics.deepfakeVitProb === 'number' && (
                <span className="rounded-full bg-slate-100 dark:bg-[#2a2a2a] border border-[var(--gpt-border)] px-3 py-1 font-mono font-semibold text-slate-800 dark:text-slate-100">
                  {rCopy.visionNetLabel}: {(forensics.deepfakeVitProb * 100).toFixed(1)}%
                </span>
              )}
              {typeof forensics.audioWav2VecProb === 'number' && (
                <span className="rounded-full bg-slate-100 dark:bg-[#2a2a2a] border border-[var(--gpt-border)] px-3 py-1 font-mono font-semibold text-slate-800 dark:text-slate-100">
                  {rCopy.audioNetLabel}: {(forensics.audioWav2VecProb * 100).toFixed(1)}%
                </span>
              )}
              {typeof forensics.audioLfccProb === 'number' && (
                <span className="rounded-full bg-slate-100 dark:bg-[#2a2a2a] border border-[var(--gpt-border)] px-3 py-1 font-mono font-semibold text-slate-800 dark:text-slate-100">
                  AudioLFCCNet: {(forensics.audioLfccProb * 100).toFixed(1)}%
                </span>
              )}
              {forensics.neuralUnavailableInconclusive && (
                <span className="rounded-full bg-amber-50 dark:bg-amber-500/15 border border-amber-300 dark:border-amber-400/35 px-3 py-1 font-mono font-semibold text-amber-800 dark:text-amber-300">
                  Neural Detector: Unavailable (Heuristic Only)
                </span>
              )}
              {typeof forensics.elaHotspotRatio === 'number' && (
                <span className="rounded-full bg-slate-100 dark:bg-[#2a2a2a] border border-[var(--gpt-border)] px-3 py-1 font-mono text-slate-700 dark:text-slate-200">
                  {rCopy.elaHotspotLabel}: {forensics.elaHotspotRatio}x
                </span>
              )}
              {typeof forensics.laplacianVariance === 'number' && (
                <span className="rounded-full bg-slate-100 dark:bg-[#2a2a2a] border border-[var(--gpt-border)] px-3 py-1 font-mono text-slate-700 dark:text-slate-200">
                  {rCopy.texVarLabel}: {forensics.laplacianVariance}
                </span>
              )}
              {typeof forensics.rgbNoiseCorr === 'number' && (
                <span className="rounded-full bg-slate-100 dark:bg-[#2a2a2a] border border-[var(--gpt-border)] px-3 py-1 font-mono text-slate-700 dark:text-slate-200">
                  {rCopy.rgbCorrLabel}: {forensics.rgbNoiseCorr}
                </span>
              )}
              {typeof forensics.fftSpectralSlope === 'number' && (
                <span className="rounded-full bg-slate-100 dark:bg-[#2a2a2a] border border-[var(--gpt-border)] px-3 py-1 font-mono text-slate-700 dark:text-slate-200">
                  {rCopy.fftSlopeLabel}: {forensics.fftSpectralSlope}
                </span>
              )}
              {typeof forensics.audioDurationSec === 'number' && (
                <span className="rounded-full bg-slate-100 dark:bg-[#2a2a2a] border border-[var(--gpt-border)] px-3 py-1 font-mono text-slate-700 dark:text-slate-200">
                  {rCopy.audioDurLabel}: {forensics.audioDurationSec}s · ZCR σ={forensics.zcrStd}
                </span>
              )}
              {typeof forensics.videoFramesSampled === 'number' && forensics.videoFramesSampled > 0 && (
                <span className="rounded-full bg-slate-100 dark:bg-[#2a2a2a] border border-[var(--gpt-border)] px-3 py-1 font-mono text-slate-700 dark:text-slate-200">
                  {rCopy.framesLabel}: {forensics.videoFramesSampled} · {rCopy.flickerLabel}: {forensics.temporalFlicker}
                </span>
              )}
            </div>

            {forensics.audioTranscript && (
              <div className="rounded-xl bg-slate-50 dark:bg-[#272727] border border-[var(--gpt-border)] p-3.5 text-xs text-slate-700 dark:text-slate-200 min-w-0">
                <p className="font-semibold text-slate-900 dark:text-white mb-1 flex items-center gap-1.5">
                  <Mic className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  {t.whisperTranscriptTitle}
                </p>
                <p className="leading-relaxed whitespace-pre-wrap overflow-wrap-anywhere">
                  {forensics.audioTranscript}
                </p>
              </div>
            )}

            {forensics.ocrText && (
              <div className="rounded-xl bg-slate-50 dark:bg-[#272727] border border-[var(--gpt-border)] p-3.5 text-xs text-slate-700 dark:text-slate-200 min-w-0">
                <p className="font-semibold text-slate-900 dark:text-white mb-1 flex items-center gap-1.5">
                  <ScanText className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                  {rCopy.easyOcrTitle}
                </p>
                <p className="leading-relaxed whitespace-pre-wrap overflow-wrap-anywhere">
                  {forensics.ocrText}
                </p>
              </div>
            )}
          </div>
        )}
    </div>
  );
}
