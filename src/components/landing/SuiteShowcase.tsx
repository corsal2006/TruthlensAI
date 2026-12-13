import { motion } from 'framer-motion';
import {
  ArrowRight,
  AudioWaveform,
  CheckCircle2,
  FileSearch,
  Globe2,
  Image as ImageIcon,
  Link2,
  Mic,
  Newspaper,
  ScanFace,
  ShieldCheck,
  Video,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { LANDING_SECTION_COPY } from '../../i18n/landingCopy';
import { UI_COPY } from '../../i18n/uiCopy';
import { useAppStore } from '../../store/useAppStore';
import { GlassCard } from '../ui/GlassCard';

export function SuiteShowcase() {
  const uiLanguage = useAppStore((s) => s.uiLanguage);
  const lCopy = UI_COPY[uiLanguage].landing;
  const secCopy = LANDING_SECTION_COPY[uiLanguage].suites;

  const metaById = {
    'verify-news': {
      to: '/app/verify-news',
      accentBg: 'bg-sky-50 dark:bg-sky-500/15 border-sky-200 dark:border-sky-400/30',
      accentText: 'text-sky-700 dark:text-sky-300',
      Icon: Newspaper,
      inputIcons: [FileSearch, Link2, ImageIcon, Video],
    },
    deepfake: {
      to: '/app/deepfake',
      accentBg: 'bg-indigo-50 dark:bg-indigo-500/15 border-indigo-200 dark:border-indigo-400/30',
      accentText: 'text-indigo-700 dark:text-indigo-300',
      Icon: ScanFace,
      inputIcons: [ImageIcon, Video],
    },
    'fake-audio': {
      to: '/app/fake-audio',
      accentBg: 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-400/30',
      accentText: 'text-emerald-700 dark:text-emerald-300',
      Icon: AudioWaveform,
      inputIcons: [Mic, Globe2],
    },
  } as const;

  const suites = secCopy.cards.map((card) => {
    const m = metaById[card.id];
    return {
      ...card,
      to: m.to,
      accentBg: m.accentBg,
      accentText: m.accentText,
      Icon: m.Icon,
      inputs: card.inputs.map((label, i) => ({
        icon: m.inputIcons[i] ?? FileSearch,
        label,
      })),
    };
  });

  return (
    <section id="suites" className="py-14 sm:py-20 px-4 sm:px-6 max-w-6xl mx-auto">
      <div className="max-w-3xl mb-10 sm:mb-12 space-y-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 dark:bg-white/10 border border-slate-200/80 dark:border-white/15 px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-xs">
          <ShieldCheck className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
          {lCopy.suitesPill}
        </span>
        <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-white">
          {lCopy.suitesTitle}
        </h2>
        <p className="text-slate-600 dark:text-slate-300 text-base sm:text-lg leading-relaxed">
          {lCopy.suitesSub}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {suites.map((suite, idx) => {
          const Icon = suite.Icon;
          return (
            <motion.div
              key={suite.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: idx * 0.08 }}
            >
              <GlassCard strong className="p-6 h-full flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${suite.accentBg} ${suite.accentText}`}
                    >
                      {suite.badge}
                    </span>
                    <span
                      className={`h-9 w-9 rounded-xl border flex items-center justify-center shrink-0 ${suite.accentBg} ${suite.accentText}`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                      {suite.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                      {suite.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {suite.inputs.map((inp) => {
                      const InpIcon = inp.icon;
                      return (
                        <span
                          key={inp.label}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100/90 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                        >
                          <InpIcon className="h-3 w-3 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                          {inp.label}
                        </span>
                      );
                    })}
                  </div>

                  <div className="rounded-xl bg-slate-50/90 dark:bg-black/30 border border-slate-200/80 dark:border-white/10 p-3.5 space-y-1">
                    <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {secCopy.proofLabel}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {suite.proofExample}
                    </p>
                  </div>
                </div>

                <Link
                  to={suite.to}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] w-full rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs sm:text-sm font-bold shadow-sm hover:opacity-90 transition"
                >
                  {suite.cta}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </GlassCard>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
