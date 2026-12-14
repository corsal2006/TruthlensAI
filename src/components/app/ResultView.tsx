import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Flag,
  HelpCircle,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import { TRANSLATIONS } from '../../i18n/translations';
import { UI_COPY } from '../../i18n/uiCopy';
import { useAppStore } from '../../store/useAppStore';
import type { AnalysisResult, UILanguage } from '../../types/satyacheck';
import { HighlightedText } from '../ui/HighlightedText';
import { RiskGauge } from '../ui/RiskGauge';
import { ExplainablePanel } from './ExplainablePanel';
import { HumanProofSection } from './HumanProofSection';

interface ResultViewProps {
  result: AnalysisResult;
  onReset: () => void;
}

function getReliabilitySummary(result: AnalysisResult, uiLanguage: UILanguage = 'en') {
  const risk = Math.max(0, Math.min(100, Math.round(result.riskScore)));
  const reliability = 100 - risk;
  const lv = result.liveVerification?.verdictLabel?.toLowerCase() ?? '';
  const neuralUnavailable = Boolean(
    result.modelSummary?.neuralUnavailableInconclusive || result.forensics?.neuralUnavailableInconclusive,
  );

  if (neuralUnavailable) {
    const headlineMap: Record<UILanguage, string> = {
      en: 'Neural Deepfake Detector Unavailable — Inconclusive',
      hi: 'न्यूरल डीपफेक डिटेक्टर उपलब्ध नहीं — अनिर्णित परिणाम',
      mr: 'न्यूरल डीपफेक डिटेक्टर उपलब्ध नाही — अनिर्णित निकाल',
    };
    const detailMap: Record<UILanguage, string> = {
      en:
        result.modelSummary?.unavailableReason ||
        result.forensics?.unavailableReason ||
        'Heavy neural vision/audio weights could not run on this server tier. Physical metadata, JPEG ELA compression, and spectral metrics remain available below without making an unsupported definitive deepfake verdict.',
      hi: 'सीमित सर्वर संसाधनों के कारण भारी न्यूरल डीपफेक मॉडल नहीं चल सका। नीचे दिए गए EXIF मेटाडेटा और ELA कम्प्रेशन प्रमाण देखें; कोई निश्चित डीपफेक निर्णय नहीं दिया गया है।',
      mr: 'मर्यादित सर्व्हर मेमरीमुळे जड न्यूरल डीपफेक मॉडेल चालू शकले नाही. खालील EXIF मेटाडेटा व ELA तपासणी पहा; निश्चित निर्णय दिलेला नाही.',
    };
    return {
      reliability,
      risk,
      headline: headlineMap[uiLanguage] ?? headlineMap.en,
      detail: detailMap[uiLanguage] ?? detailMap.en,
      bannerClass:
        'bg-amber-50/90 dark:bg-amber-500/12 border-amber-200 dark:border-amber-400/30 text-amber-950 dark:text-amber-100',
      pillClass: 'bg-amber-500 text-slate-950',
      Icon: AlertTriangle,
      isInconclusive: true,
    };
  }
  const isVisualDeepfake = result.suite === 'deepfake' || (result.modality === 'image' && !result.forensics?.ocrText);
  const isAudio = result.suite === 'fake_audio' || result.modality === 'audio';
  const rCopy = UI_COPY[uiLanguage].result;

  const highDetail: Record<UILanguage, string> = {
    en: `TruthLens AI found a ${risk}% manipulation / misinformation risk (${reliability}% authenticity score). Inspect the exact proof cards below for why this was flagged.`,
    hi: `TruthLens AI को ${risk}% हेरफेर या भ्रामक जानकारी का जोखिम मिला है (${reliability}% विश्वसनीयता)। नीचे सटीक प्रमाण देखें।`,
    mr: `TruthLens AI ला ${risk}% छेडछाड किंवा चुकीच्या माहितीचा धोका आढळला आहे (${reliability}% विश्वासार्हता). खालील अचूक पुरावे पहा.`,
  };

  const medDetail: Record<UILanguage, string> = {
    en: `Authenticity / reliability sits at ${reliability}% (${risk}% risk). Mixed compression or unverified live news signals were detected—review the proof details below.`,
    hi: `विश्वसनीयता स्कोर ${reliability}% है (${risk}% जोखिम)। मिश्रित संकेत या असत्यापित समाचार मिले—नीचे प्रमाण देखें।`,
    mr: `विश्वासार्हता ${reliability}% आहे (${risk}% धोका). मिश्र संपादन किंवा अपुष्ट बातम्या आढळल्या—खालील तपशील तपासा.`,
  };

  const lowDetail: Record<UILanguage, string> = {
    en: `Authenticity / reliability is ${reliability}% (${risk}% risk). Consistent with natural camera/vocal signatures, trusted domains, or live news corroboration—see proof below.`,
    hi: `प्रामाणिकता स्कोर ${reliability}% है (${risk}% जोखिम)। प्राकृतिक कैमरा/आवाज़ और भरोसेमंद स्रोतों से मेल—नीचे प्रमाण देखें।`,
    mr: `विश्वासार्हता ${reliability}% आहे (${risk}% धोका). नैसर्गिक कॅमेरा/आवाज आणि विश्वासार्ह स्रोतांशी सुसंगत—खालील पुरावे पहा.`,
  };

  if (result.riskLevel === 'High' || lv.includes('false') || lv.includes('misleading')) {
    return {
      reliability,
      risk,
      headline: isVisualDeepfake
        ? result.modality === 'video'
          ? rCopy.fakeVidHeadline
          : rCopy.fakeImgHeadline
        : isAudio
          ? rCopy.fakeAudioHeadline
          : rCopy.fakeNewsHeadline,
      detail: highDetail[uiLanguage],
      bannerClass:
        'bg-rose-50/90 dark:bg-rose-500/12 border-rose-200 dark:border-rose-400/30 text-rose-900 dark:text-rose-100',
      pillClass: 'bg-rose-600 text-white',
      Icon: ShieldAlert,
      isInconclusive: false,
    };
  }

  if (result.riskLevel === 'Medium' || lv.includes('unverified') || lv.includes('suspicious')) {
    return {
      reliability,
      risk,
      headline: isVisualDeepfake
        ? rCopy.uncertainVisualHeadline
        : isAudio
          ? rCopy.uncertainAudioHeadline
          : rCopy.uncertainNewsHeadline,
      detail: medDetail[uiLanguage],
      bannerClass:
        'bg-amber-50/90 dark:bg-amber-500/12 border-amber-200 dark:border-amber-400/30 text-amber-950 dark:text-amber-100',
      pillClass: 'bg-amber-500 text-slate-950',
      Icon: HelpCircle,
      isInconclusive: false,
    };
  }

  return {
    reliability,
    risk,
    headline: isVisualDeepfake
      ? result.modality === 'video'
        ? rCopy.realVidHeadline
        : rCopy.realImgHeadline
      : isAudio
        ? rCopy.realAudioHeadline
        : rCopy.realNewsHeadline,
    detail: lowDetail[uiLanguage],
    bannerClass:
      'bg-emerald-50/90 dark:bg-emerald-500/12 border-emerald-200 dark:border-emerald-400/30 text-emerald-950 dark:text-emerald-100',
    pillClass: 'bg-emerald-600 text-white',
    Icon: CheckCircle2,
    isInconclusive: false,
  };
}

function downloadShareCard(result: AnalysisResult, uiLanguage: UILanguage = 'en') {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 540;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const summary = getReliabilitySummary(result, uiLanguage);

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 960, 540);

  const riskColor =
    result.riskLevel === 'Low' ? '#059669' : result.riskLevel === 'Medium' ? '#D97706' : '#E11D48';

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, 912, 492);

  ctx.fillStyle = '#475569';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('TruthLens AI · Verification & Proof Report', 54, 72);

  ctx.fillStyle = riskColor;
  ctx.font = 'bold 38px sans-serif';
  ctx.fillText(summary.headline, 54, 132, 840);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(
    summary.isInconclusive
      ? 'Status: INCONCLUSIVE · Neural Detector Unavailable (Heuristic Evidence Only)'
      : `Authenticity/Trust: ${summary.reliability}%   ·   Fake/Risk Score: ${summary.risk}%   ·   Confidence: ${result.confidence ?? 'N/A'}%`,
    54,
    182
  );

  ctx.fillStyle = '#334155';
  ctx.font = '18px sans-serif';
  ctx.fillText(`Language: ${result.language}   ·   Modality: ${result.modality.toUpperCase()}`, 54, 222);

  ctx.fillStyle = '#0f172a';
  ctx.font = '19px sans-serif';
  ctx.fillText(`“${result.inputPreview.slice(0, 108)}”`, 54, 286, 840);

  if (result.matchedFactCheck) {
    ctx.fillStyle = '#059669';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText(`Matched Source: ${result.matchedFactCheck.source}`, 54, 360);
    ctx.fillStyle = '#334155';
    ctx.font = '18px sans-serif';
    ctx.fillText(result.matchedFactCheck.verdict.slice(0, 88), 54, 392, 840);
  }

  ctx.fillStyle = '#64748b';
  ctx.font = '15px sans-serif';
  ctx.fillText('Disclaimer: Probabilistic forensic & news estimate. Always verify primary sources.', 54, 480);

  const link = document.createElement('a');
  link.download = `truthlens-report-${result.riskScore}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export function ResultView({ result, onReset }: ResultViewProps) {
  const uiLanguage = useAppStore((s) => s.uiLanguage);
  const triggerNewCheck = useAppStore((s) => s.triggerNewCheck);
  const t = TRANSLATIONS[uiLanguage].app.result;
  const appT = TRANSLATIONS[uiLanguage].app;
  const rCopy = UI_COPY[uiLanguage].result;
  const cCopy = UI_COPY[uiLanguage].composer;
  const [copied, setCopied] = useState(false);
  const [reported, setReported] = useState(false);

  const relSummary = getReliabilitySummary(result, uiLanguage);
  const VerdictIcon = relSummary.Icon;

  const handleCopy = async () => {
    const scoreLine = relSummary.isInconclusive
      ? 'INCONCLUSIVE | Neural Detector Unavailable'
      : `${relSummary.reliability}${rCopy.authenticTrustBadge} | ${relSummary.risk}%${typeof result.confidence === 'number' ? ` | ${UI_COPY[uiLanguage].gauge.confidenceLabel} ${result.confidence}%` : ''}`;
    const summary = `TruthLens AI: ${relSummary.headline}\n${scoreLine}\n${result.explanation}`;
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const modalityList = [
    { label: rCopy.metricClaim, value: result.modalityScores.text },
    { label: rCopy.metricImage, value: result.modalityScores.image },
    { label: rCopy.metricAudio, value: result.modalityScores.audio },
    { label: rCopy.metricVideo, value: result.modalityScores.video },
  ];

  const hasForensics = Boolean(result.forensics?.elaPreviewUrl || result.forensics?.faceOverlayUrl);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-4 min-w-0 w-full"
    >
      {/* Top Verdict Card */}
      <div className="rounded-2xl border border-[var(--gpt-border)] bg-white dark:bg-[#1f1f1f] p-4 sm:p-6 space-y-5 min-w-0">
        <div
          className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${relSummary.bannerClass}`}
        >
          <div className="flex items-start gap-3 min-w-0">
            <div className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${relSummary.pillClass}`}>
              <VerdictIcon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base sm:text-lg font-bold leading-snug">
                  {relSummary.headline}
                </h2>
                <span className="rounded-full bg-white/85 dark:bg-slate-950/60 border border-current/20 px-2.5 py-0.5 text-[11px] font-bold tabular-nums">
                  {relSummary.isInconclusive
                    ? 'INCONCLUSIVE · Neural N/A'
                    : `${relSummary.reliability}${rCopy.authenticTrustBadge}`}
                </span>
              </div>
              <p className="text-xs sm:text-[13px] opacity-90 leading-relaxed overflow-wrap-anywhere">
                {relSummary.detail}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerNewCheck();
              onReset();
            }}
            className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-white dark:text-slate-950 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-white shadow-xs hover:opacity-90 transition cursor-pointer shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            {appT.newCheck}
          </button>
        </div>

        <div className="flex flex-col md:flex-row gap-6 items-center md:items-start min-w-0">
          <div className="shrink-0">
            <RiskGauge
              score={result.riskScore}
              level={result.riskLevel}
              confidence={result.confidence}
              inconclusive={Boolean(
                result.modelSummary?.neuralUnavailableInconclusive || result.forensics?.neuralUnavailableInconclusive,
              )}
            />
          </div>

          <div className="flex-1 space-y-4 min-w-0 w-full">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-sky-50 dark:bg-sky-500/15 border border-sky-200 dark:border-sky-400/30 px-2.5 py-0.5 text-xs font-semibold text-sky-800 dark:text-sky-200">
                  {result.language}
                </span>
                <span className="rounded-full bg-slate-100 dark:bg-white/10 border border-[var(--gpt-border)] px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                  {cCopy.tabLabels[result.modality]}
                </span>
                <span className="rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-400/30 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  {result.engineSource === 'fastapi-ml' ? rCopy.fastApiBadge : rCopy.localEngineBadge}
                </span>
              </div>

              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-white px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#2a2a2a] hover:bg-slate-200/70 dark:hover:bg-[#333] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t.checkAnother}
              </button>
            </div>

            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed overflow-wrap-anywhere">
              {result.explanation}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {modalityList.map((m) => (
                <div
                  key={m.label}
                  className="rounded-xl bg-slate-50 dark:bg-[#272727] border border-[var(--gpt-border)] px-3.5 py-2.5 min-w-0"
                >
                  <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
                    <span className="text-slate-600 dark:text-slate-300 font-medium truncate">{m.label}</span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums shrink-0">
                      {relSummary.isInconclusive && m.value !== null && m.label !== rCopy.metricClaim
                        ? 'Inconclusive'
                        : m.value !== null
                          ? `${m.value}${rCopy.riskSuffix}`
                          : rCopy.naLabel}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        m.value === null
                          ? 'w-0'
                          : m.value >= 70
                            ? 'bg-rose-500'
                            : m.value >= 35
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                      }`}
                      style={{ width: `${m.value ?? 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Explicit Why It's Real / Why It's AI Proofs — Always Visible */}
      <HumanProofSection result={result} />

      {/* Side-by-Side Visual Forensics Heatmaps — Always Visible */}
      {hasForensics && (
        <section className="rounded-2xl border border-[var(--gpt-border)] bg-white dark:bg-[#1f1f1f] p-4 sm:p-5 space-y-4 min-w-0">
          <div>
            <h3 className="font-display text-sm sm:text-base font-semibold text-slate-950 dark:text-white">
              {t.forensicsTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {rCopy.elaSubtitle}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {result.forensics?.elaPreviewUrl && (
              <div className="space-y-1.5 min-w-0">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {rCopy.elaTitle}
                </p>
                <img
                  src={result.forensics.elaPreviewUrl}
                  alt={rCopy.elaTitle}
                  className="rounded-xl border border-[var(--gpt-border)] max-h-60 w-full object-contain bg-black"
                />
              </div>
            )}
            {result.forensics?.faceOverlayUrl && (
              <div className="space-y-1.5 min-w-0">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {rCopy.faceMeshTitle} ({result.forensics.facesDetected ?? 1} {rCopy.facesDetectedSuffix})
                </p>
                <img
                  src={result.forensics.faceOverlayUrl}
                  alt={rCopy.faceMeshTitle}
                  className="rounded-xl border border-[var(--gpt-border)] max-h-60 w-full object-contain bg-black"
                />
              </div>
            )}
          </div>
        </section>
      )}

      {/* Highlighted Claim & Suspicious Signals */}
      {result.originalText && !result.originalText.startsWith('[Visual analysis only') && (
        <section className="rounded-2xl border border-[var(--gpt-border)] bg-white dark:bg-[#1f1f1f] p-4 sm:p-5 space-y-3 min-w-0">
          <h3 className="font-display text-sm sm:text-base font-semibold text-slate-950 dark:text-white">
            {t.highlightedPhrases}
          </h3>
          <HighlightedText text={result.originalText} phrases={result.highlightedPhrases} riskLevel={result.riskLevel} />
        </section>
      )}

      {/* Full Explainable AI Breakdown — Always Expanded, Never Collapsing */}
      <ExplainablePanel result={result} />

      {result.matchedFactCheck && (
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-400/30 bg-emerald-50/60 dark:bg-emerald-500/10 p-4 sm:p-5 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 dark:bg-emerald-500/20 border border-emerald-200 dark:border-emerald-400/30 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-200">
                {t.matchedFactCheck} · {result.matchedFactCheck.source}
              </span>
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-950 dark:text-white overflow-wrap-anywhere">
                {result.matchedFactCheck.claim}
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 overflow-wrap-anywhere">
                {result.matchedFactCheck.verdict}
              </p>
            </div>
            <a
              href={result.matchedFactCheck.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-xl bg-white dark:bg-[#2a2a2a] border border-[var(--gpt-border)] text-xs font-semibold text-sky-700 dark:text-sky-300 shadow-xs shrink-0"
            >
              {t.viewSource}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      )}

      {/* ChatGPT-Style Response Action Footer */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadShareCard(result, uiLanguage)}
            className="min-h-[36px] px-3.5 rounded-xl bg-white dark:bg-[#2a2a2a] hover:bg-slate-50 dark:hover:bg-[#333] border border-[var(--gpt-border)] text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
            {t.shareCard}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[36px] px-3.5 rounded-xl bg-white dark:bg-[#2a2a2a] hover:bg-slate-50 dark:hover:bg-[#333] border border-[var(--gpt-border)] text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? t.copied : t.copySummary}
          </button>
          <button
            type="button"
            onClick={() => setReported(true)}
            className="min-h-[36px] px-3.5 rounded-xl bg-white dark:bg-[#2a2a2a] hover:bg-slate-50 dark:hover:bg-[#333] border border-[var(--gpt-border)] text-xs font-medium text-slate-600 dark:text-slate-300 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Flag className="h-3.5 w-3.5 text-amber-500" />
            {reported ? t.reported : t.reportWrong}
          </button>
        </div>

        <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" aria-hidden="true" />
          {t.disclaimer}
        </p>
      </div>
    </motion.div>
  );
}
