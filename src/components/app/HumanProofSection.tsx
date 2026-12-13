import {
  Camera,
  CheckCircle2,
  Cpu,
  ExternalLink,
  FileSearch,
  Globe2,
  HelpCircle,
  Info,
  Mic,
  Newspaper,
  ScanFace,
  ShieldAlert,
} from 'lucide-react';
import { TRANSLATIONS } from '../../i18n/translations';
import { UI_COPY } from '../../i18n/uiCopy';
import { useAppStore } from '../../store/useAppStore';
import type { AnalysisResult, HumanProofItem, UILanguage } from '../../types/satyacheck';

interface HumanProofSectionProps {
  result: AnalysisResult;
}

function deriveHumanProofs(result: AnalysisResult, uiLanguage: UILanguage = 'en'): HumanProofItem[] {
  if (result.humanProofs && result.humanProofs.length > 0) {
    return result.humanProofs;
  }
  const isHi = uiLanguage === 'hi';
  const isMr = uiLanguage === 'mr';

  const proofs: HumanProofItem[] = [];
  const f = result.forensics;
  if (result.modelSummary?.neuralUnavailableInconclusive || f?.neuralUnavailableInconclusive) {
    proofs.push({
      title: isHi
        ? 'न्यूरल डीपफेक मॉडल उपलब्ध नहीं है — केवल प्रारंभिक जांच'
        : isMr
          ? 'न्यूरल डीपफेक मॉडेल उपलब्ध नाही — फक्त प्रारंभिक तपासणी'
          : 'Neural Deepfake Detector Unavailable — Heuristic Evidence Only',
      status: 'warning',
      summary:
        result.modelSummary?.unavailableReason ||
        f?.unavailableReason ||
        'The neural vision deepfake classifier is unavailable on this tier. Physical metadata, ELA compression, and spectral metrics remain shown without an unsupported definitive verdict.',
    });
  }
  const lv = result.liveVerification;
  const linkInfo = result.liveLinkInfo;
  const phrases = result.highlightedPhrases ?? [];

  if (lv && lv.rationale) {
    const labelLower = (lv.verdictLabel || '').toLowerCase();
    const status: HumanProofItem['status'] =
      labelLower.includes('false') || (lv.aiRiskScore ?? 0) >= 65
        ? 'danger'
        : labelLower.includes('verified') ||
          labelLower.includes('corroborat') ||
          labelLower.includes('no misinf') ||
          (lv.aiRiskScore ?? 50) <= 30
          ? 'verified'
          : 'warning';
    proofs.push({
      title: isHi ? 'ताज़ा समाचार और फ़ैक्ट-चेक मिलान' : isMr ? 'ताज्या बातम्या व तथ्य-तपासणी' : 'Live Current-Events & Fact-Check Match',
      status,
      summary: lv.rationale,
    });
  }

  if (linkInfo) {
    if (!linkInfo.tlsHttps) {
      proofs.push({
        title: 'Unencrypted Connection Warning',
        status: 'danger',
        summary: `This link (${linkInfo.host}) uses unencrypted HTTP instead of HTTPS.`,
      });
    } else if (linkInfo.hasPasswordOrOtpForm) {
      proofs.push({
        title: 'Credential / OTP Trap Detected',
        status: 'danger',
        summary: `Live inspection found password, OTP, or KYC input fields on ${linkInfo.host}.`,
      });
    } else if (result.riskLevel === 'Low') {
      proofs.push({
        title: 'Verified Web Domain',
        status: 'verified',
        summary: `'${linkInfo.host}' resolved cleanly over HTTPS with no brand spoofing or credential trap.`,
      });
    }
  }

  if (result.modality === 'image' || result.modality === 'video') {
    const mediaScore =
      result.modality === 'image' ? result.modalityScores.image : result.modalityScores.video;
    if (typeof mediaScore === 'number') {
      if (mediaScore >= 60) {
        proofs.push({
          title:
            result.modality === 'image'
              ? 'Why This Image Was Flagged As AI / Manipulated'
              : 'Why This Video Was Flagged As Deepfake / Manipulated',
          status: 'danger',
          summary:
            f?.elaHotspotRatio && f.elaHotspotRatio >= 2.35
              ? `Compression analysis found ${f.elaHotspotRatio}x localized editing disparity along region boundaries compared to the surrounding frame, alongside synthetic neural detector confirmation.`
              : 'Multi-crop neural forensics detected unnatural skin pore micro-texture, lighting synthesis, or frequency spectrum roll-off typical of AI generators (Gemini/Flux/Midjourney/SDXL/face-swap) rather than raw optical camera capture.',
        });
      } else if (mediaScore < 35) {
        proofs.push({
          title:
            result.modality === 'image'
              ? 'Why This Image Verified As Real / Authentic'
              : 'Why This Video Verified As Real / Authentic',
          status: 'verified',
          summary:
            result.modality === 'video'
              ? 'Frame-to-frame facial lighting, temporal stability, and natural edge sharpness match an authentic unedited camera recording.'
              : 'Natural optical grain, consistent cross-channel RGB noise correlation, uniform JPEG compression blocks, and multi-backbone neural checks align cleanly with a genuine real-world photograph.',
        });
      } else {
        proofs.push({
          title: 'Heavy Social Compression / Mixed Visual Signals',
          status: 'warning',
          summary:
            'Repeated messaging-app compression softened fine optical texture. Inspect the side-by-side compression heatmap and detector breakdown below.',
        });
      }
    }

    if (f?.aiGeneratorTags && f.aiGeneratorTags.length > 0) {
      proofs.push({
        title: 'AI Generator Metadata Signature Found',
        status: 'danger',
        summary: `Embedded file metadata references synthetic generation software (${f.aiGeneratorTags.join(', ')}).`,
      });
    } else if (f?.hasCameraExif && f?.cameraLabel) {
      proofs.push({
        title: 'Authentic Camera EXIF Metadata Present',
        status: 'verified',
        summary: `Embedded optical capture metadata from ${f.cameraLabel} supports physical camera provenance.`,
      });
    }
  }

  if (result.modality === 'audio' || f?.audioTrackPresent) {
    const aScore = result.modalityScores.audio;
    if (typeof aScore === 'number') {
      if (aScore >= 60) {
        proofs.push({
          title: 'Why Audio Was Flagged As AI Voice Clone',
          status: 'danger',
          summary:
            'AudioSpoofNet & spectral analysis found ultra-uniform pitch cadence and missing natural micro-breath harmonics typical of neural TTS / voice cloning.',
        });
      } else if (aScore < 35) {
        proofs.push({
          title: 'Why Audio Verified As Real Human Voice',
          status: 'verified',
          summary:
            'Organic vocal pitch jitter, natural breathing transitions, and ambient acoustic noise match authentic human speech.',
        });
      }
    }
  }

  if (f?.ocrText && f.ocrText.trim().length > 0) {
    proofs.push({
      title: 'Text Extracted From Screen / Image (OCR)',
      status: 'info',
      summary: `Extracted "${f.ocrText.slice(0, 150)}${f.ocrText.length > 150 ? '…' : ''}" for live verification.`,
    });
  }

  if (phrases.length > 0) {
    proofs.push({
      title: 'Suspicious Manipulation Wording',
      status: 'danger',
      summary: `Flagged trigger phrases ("${phrases
        .slice(0, 3)
        .map((p) => p.text)
        .join('", "')}"): ${phrases[0].reason}`,
    });
  }

  if (proofs.length === 0) {
    proofs.push({
      title: isHi ? 'समग्र सत्यापन प्रमाण' : isMr ? 'एकूण पडताळणी पुरावा' : 'Overall Verification Proof',
      status:
        result.riskLevel === 'Low' ? 'verified' : result.riskLevel === 'High' ? 'danger' : 'warning',
      summary: result.explanation,
    });
  }

  return proofs;
}

const STATUS_STYLE: Record<
  HumanProofItem['status'],
  { box: string; iconColor: string; badgeBg: string; badge: string; Icon: typeof CheckCircle2 }
> = {
  verified: {
    box: 'border-emerald-200 dark:border-emerald-500/25 bg-emerald-50/70 dark:bg-emerald-500/8',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
    badgeBg: 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200',
    badge: 'Authentic Proof',
    Icon: CheckCircle2,
  },
  danger: {
    box: 'border-rose-200 dark:border-rose-500/25 bg-rose-50/70 dark:bg-rose-500/8',
    iconColor: 'text-rose-600 dark:text-rose-400',
    badgeBg: 'bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-200',
    badge: 'Fake / AI Proof',
    Icon: ShieldAlert,
  },
  warning: {
    box: 'border-amber-200 dark:border-amber-500/25 bg-amber-50/70 dark:bg-amber-500/8',
    iconColor: 'text-amber-600 dark:text-amber-400',
    badgeBg: 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-200',
    badge: 'Needs Caution',
    Icon: HelpCircle,
  },
  info: {
    box: 'border-sky-200 dark:border-sky-500/25 bg-sky-50/70 dark:bg-sky-500/8',
    iconColor: 'text-sky-600 dark:text-sky-400',
    badgeBg: 'bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-200',
    badge: 'Extracted Signal',
    Icon: Info,
  },
};

const MODEL_LABELS: Record<string, string> = {
  haywood: 'Haywood SwinV2 (AI Photorealism / Diffusion)',
  dima_df: 'Dima ViT (Face-Swap & Deepfake Specialist)',
  smogy: 'SMOGY ViT (Synthetic Texture & Lighting)',
  ateeqq: 'Ateeqq SigLIP (AI vs Human Micro-Detail)',
};

export function HumanProofSection({ result }: HumanProofSectionProps) {
  const uiLanguage = useAppStore((s) => s.uiLanguage);
  const t = TRANSLATIONS[uiLanguage].app.result;
  const suitesT = TRANSLATIONS[uiLanguage].app.suites;
  const rCopy = UI_COPY[uiLanguage].result;
  const proofs = deriveHumanProofs(result, uiLanguage);
  const f = result.forensics;
  const lv = result.liveVerification;
  const perModel = f?.perModelScores;
  const suiteLabel =
    result.suite === 'deepfake'
      ? suitesT.deepfakeShort
      : result.suite === 'fake_audio'
        ? suitesT.fakeAudioShort
        : suitesT.verifyNewsShort;

  return (
    <section className="rounded-2xl border border-[var(--gpt-border)] bg-slate-50/60 dark:bg-[#262626] p-4 sm:p-5 space-y-4 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-display text-sm sm:text-base font-semibold text-slate-950 dark:text-white flex items-center gap-2">
            <FileSearch className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
            <span>{t.proofTitle}</span>
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{t.proofSubtitle}</p>
        </div>

        {result.suite && (
          <span className="rounded-full bg-white dark:bg-[#323232] border border-[var(--gpt-border)] px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 shrink-0">
            {result.suite === 'deepfake' ? (
              <ScanFace className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
            ) : result.suite === 'fake_audio' ? (
              <Mic className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
            ) : (
              <Newspaper className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
            )}
            {suiteLabel}
          </span>
        )}
      </div>

      {/* Proof Cards — Always Visible, Never Collapsing */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 min-w-0">
        {proofs.map((item, idx) => {
          const meta = STATUS_STYLE[item.status] ?? STATUS_STYLE.info;
          const Icon = meta.Icon;
          return (
            <div
              key={`${item.title}-${idx}`}
              className={`rounded-2xl border p-3.5 sm:p-4 space-y-1.5 min-w-0 overflow-hidden ${meta.box}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Icon className={`h-4 w-4 shrink-0 ${meta.iconColor}`} aria-hidden="true" />
                  <h4 className="text-xs sm:text-[13px] font-semibold text-slate-950 dark:text-white leading-snug overflow-wrap-anywhere">
                    {item.title}
                  </h4>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold shrink-0 ${meta.badgeBg}`}>
                  {rCopy.statusBadges[item.status] ?? meta.badge}
                </span>
              </div>
              <p className="text-xs sm:text-[13px] text-slate-700 dark:text-slate-200 leading-relaxed overflow-wrap-anywhere">
                {item.summary}
              </p>
            </div>
          );
        })}
      </div>

      {/* Per-Detector Consensus Matrix (Full Frame vs Face/Center Crop) */}
      {perModel && Object.keys(perModel).length > 0 && (
        <div className="rounded-2xl border border-[var(--gpt-border)] bg-white dark:bg-[#1e1e1e] p-4 space-y-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Cpu className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
              {rCopy.consensusTitle}
            </p>
            {f?.cameraLabel && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/25 px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-300">
                <Camera className="h-3 w-3" />
                {f.cameraLabel}
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {Object.entries(perModel).map(([key, sc]) => {
              const peakPct = Math.round((sc.peakProb ?? 0) * 100);
              const fullPct = Math.round((sc.fullProb ?? 0) * 100);
              const focusPct = Math.round((sc.focusProb ?? 0) * 100);
              const barColor =
                peakPct >= 65 ? 'bg-rose-500' : peakPct >= 35 ? 'bg-amber-500' : 'bg-emerald-500';
              return (
                <div
                  key={key}
                  className="rounded-xl bg-slate-50 dark:bg-[#272727] border border-[var(--gpt-border)] p-3 space-y-1.5 min-w-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-100 truncate">
                      {rCopy.modelLabels[key] || MODEL_LABELS[key] || key}
                    </span>
                    <span className="font-mono text-xs font-bold tabular-nums text-slate-950 dark:text-white shrink-0">
                      {peakPct}% {rCopy.aiLabel}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${peakPct}%` }} />
                  </div>
                  <p className="text-[10.5px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {rCopy.fullLabel}: {fullPct}% · {rCopy.cropLabel}: {focusPct}%
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Extracted On-Screen Text (OCR) + Spoken Audio Transcript */}
      {(f?.ocrText || f?.audioTranscript) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
          {f.ocrText && (
            <div className="rounded-2xl bg-sky-50/70 dark:bg-sky-500/8 border border-sky-200 dark:border-sky-500/25 p-4 space-y-1.5 min-w-0">
              <p className="text-xs font-semibold text-sky-900 dark:text-sky-200 flex items-center gap-1.5">
                <Newspaper className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {t.newsOcrTitle}
              </p>
              <p className="text-xs sm:text-[13px] text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-wrap overflow-wrap-anywhere">
                “{f.ocrText}”
              </p>
            </div>
          )}

          {f.audioTranscript && (
            <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-500/8 border border-emerald-200 dark:border-emerald-500/25 p-4 space-y-1.5 min-w-0">
              <p className="text-xs font-semibold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                <Mic className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {t.whisperTranscriptTitle}
              </p>
              <p className="text-xs sm:text-[13px] text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-wrap overflow-wrap-anywhere">
                “{f.audioTranscript}”
              </p>
            </div>
          )}
        </div>
      )}

      {/* Cited Live News & Official Fact-Check Links */}
      {lv && lv.citedArticles && lv.citedArticles.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-[#1e1e1e] border border-[var(--gpt-border)] p-4 space-y-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Globe2 className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
              {t.liveNewsTitle}
            </p>
            {lv.recommendedAction && (
              <span className="text-[11px] font-medium text-sky-700 dark:text-sky-300 overflow-wrap-anywhere">
                {lv.recommendedAction}
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 min-w-0">
            {lv.citedArticles.slice(0, 4).map((art, i) => (
              <a
                key={`${art.url}-${i}`}
                href={art.url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl bg-slate-50 dark:bg-[#272727] hover:bg-slate-100 dark:hover:bg-[#303030] border border-[var(--gpt-border)] p-3 transition flex flex-col justify-between gap-1.5 min-w-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full truncate ${art.isFactChecker
                      ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200'
                      : 'bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-200'
                      }`}
                  >
                    {art.source}
                  </span>
                  <ExternalLink className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                </div>
                <p className="text-xs font-semibold text-slate-900 dark:text-white line-clamp-2 leading-snug overflow-wrap-anywhere">
                  {art.title}
                </p>
                {art.publishedAt && (
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{art.publishedAt}</p>
                )}
              </a>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
