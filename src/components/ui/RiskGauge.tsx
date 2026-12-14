import { motion } from 'framer-motion';
import { UI_COPY } from '../../i18n/uiCopy';
import { useAppStore } from '../../store/useAppStore';
import type { RiskLevel, UILanguage } from '../../types/satyacheck';

interface RiskGaugeProps {
  score: number;
  level: RiskLevel;
  confidence?: number | null;
  size?: number;
  inconclusive?: boolean;
}

const RISK_META: Record<
  RiskLevel,
  { stroke: string; badgeBg: string; text: string; label: string; verdictShort: string }
> = {
  Low: {
    stroke: '#10B981',
    badgeBg: 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-400/35 text-emerald-700 dark:text-emerald-300',
    text: 'text-emerald-600 dark:text-emerald-400',
    label: 'LOW RISK',
    verdictShort: 'Likely Reliable',
  },
  Medium: {
    stroke: '#F59E0B',
    badgeBg: 'bg-amber-50 dark:bg-amber-500/15 border-amber-200 dark:border-amber-400/35 text-amber-800 dark:text-amber-300',
    text: 'text-amber-600 dark:text-amber-400',
    label: 'MEDIUM RISK',
    verdictShort: 'Unverified / Caution',
  },
  High: {
    stroke: '#F43F5E',
    badgeBg: 'bg-rose-50 dark:bg-rose-500/15 border-rose-200 dark:border-rose-400/35 text-rose-700 dark:text-rose-300',
    text: 'text-rose-600 dark:text-rose-400',
    label: 'HIGH RISK',
    verdictShort: 'Not Reliable / Fake Risk',
  },
};

const SCALE_HINT: Record<UILanguage, string> = {
  en: '0% Risk = Reliable · 100% Risk = Fake / Scam / Deepfake',
  hi: '0% जोखिम = विश्वसनीय · 100% = फर्जी / डीपफेक',
  mr: '0% धोका = विश्वासार्ह · 100% = बनावट / डीपफेक',
};

export function RiskGauge({ score, level, confidence = 88, size = 168, inconclusive = false }: RiskGaugeProps) {
  const reducedMotion = useAppStore((s) => s.reducedMotion);
  const uiLanguage = useAppStore((s) => s.uiLanguage);
  const gCopy = UI_COPY[uiLanguage].gauge;
  const meta = RISK_META[level];
  const levelLabel = inconclusive ? 'NEURAL UNAVAILABLE' : gCopy.labels[level];
  const verdictShort = inconclusive ? 'INCONCLUSIVE' : gCopy.verdictShort[level];
  const strokeWidth = 11;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const reliability = 100 - clamped;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-2.5 max-w-[220px]">
      <div
        className="relative flex items-center justify-center"
        style={{ width: size, height: size }}
        role="img"
        aria-label={`${gCopy.riskCaps} ${clamped}%, ${reliability}${gCopy.reliabilitySuffix}, ${verdictShort}`}
      >
        <svg width={size} height={size} className="-rotate-90 overflow-visible">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            className="stroke-slate-200 dark:stroke-white/10"
            strokeWidth={strokeWidth}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={meta.stroke}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={reducedMotion ? { strokeDashoffset: dashOffset } : { strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: dashOffset }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
          <span className="font-display text-4xl font-bold tracking-tight text-slate-950 dark:text-white tabular-nums leading-none">
            {inconclusive ? 'N/A' : clamped}
            {!inconclusive && <span className="text-lg text-slate-400 font-normal">%</span>}
          </span>
          <span className={`text-[10px] font-bold tracking-widest uppercase mt-1 ${meta.text}`}>
            {inconclusive ? 'NEURAL N/A' : gCopy.riskCaps}
          </span>
          <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-0.5 tabular-nums">
            {inconclusive ? 'Heuristics Only' : `${reliability}${gCopy.reliabilitySuffix}`}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
        <span className={`px-2.5 py-0.5 rounded-full border font-semibold ${meta.badgeBg}`} title={levelLabel}>
          {verdictShort}
        </span>
        {!inconclusive && typeof confidence === 'number' && (
          <span className="tabular-nums font-medium">{gCopy.confidenceLabel} {confidence}%</span>
        )}
      </div>

      <p className="text-[11px] text-center text-slate-500 dark:text-slate-400 leading-snug">
        {SCALE_HINT[uiLanguage]}
      </p>
    </div>
  );
}
