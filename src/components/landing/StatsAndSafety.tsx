import { ArrowRight, Eye, Lock, Scale } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LANDING_SECTION_COPY } from '../../i18n/landingCopy';
import { UI_COPY } from '../../i18n/uiCopy';
import { useAppStore } from '../../store/useAppStore';
import { BrandLogo } from '../ui/BrandLogo';
import { GlassCard } from '../ui/GlassCard';
import { MagneticButton } from '../ui/MagneticButton';

const CURRENT_YEAR = new Date().getFullYear();

function CountUpStat({ target, suffix = '', label }: { target: number; suffix?: string; label: string }) {
  const [val, setVal] = useState(0);
  const ref = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useAppStore((s) => s.reducedMotion);

  useEffect(() => {
    if (reducedMotion) return;
    const el = ref.current;
    if (!el) return;
    let started = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !started) {
          started = true;
          const start = performance.now();
          const duration = 1000;
          const step = (now: number) => {
            const p = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - p, 3);
            setVal(Math.round(target * eased));
            if (p < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        }
      },
      { threshold: 0.3 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [target, reducedMotion]);

  const displayVal = reducedMotion ? target : val;

  return (
    <div ref={ref} className="text-center p-5">
      <p className="font-display text-3xl sm:text-4xl font-bold text-slate-950 dark:text-white tabular-nums">
        {displayVal.toLocaleString()}
        <span className="text-sky-600 dark:text-sky-400">{suffix}</span>
      </p>
      <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">{label}</p>
    </div>
  );
}

export function StatsAndSafety() {
  const navigate = useNavigate();
  const user = useAppStore((s) => s.user);
  const uiLanguage = useAppStore((s) => s.uiLanguage);
  const continueAsGuest = useAppStore((s) => s.continueAsGuest);
  const openAuthModal = useAppStore((s) => s.openAuthModal);
  const lCopy = UI_COPY[uiLanguage].landing;
  const stCopy = LANDING_SECTION_COPY[uiLanguage].stats;

  const handleStart = async () => {
    if (!user) await continueAsGuest();
    navigate('/app');
  };

  return (
    <>
      <section className="py-10 px-4 sm:px-6 max-w-6xl mx-auto">
        <GlassCard strong className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200/80 dark:divide-white/10">
          <CountUpStat target={99} suffix="%" label={stCopy.statAcc} />
          <CountUpStat target={5} label={stCopy.statMods} />
          <CountUpStat target={4} label={stCopy.statLangs} />
          <CountUpStat target={12000} suffix="+" label={stCopy.statClaims} />
        </GlassCard>
      </section>

      <section id="safety" className="py-16 sm:py-20 px-4 sm:px-6 max-w-6xl mx-auto">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400 mb-2">
            {lCopy.ethicsEyebrow}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-950 dark:text-white">
            {lCopy.ethicsTitle}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            {lCopy.ethicsSub}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <GlassCard tilt className="p-6 space-y-3">
            <div className="h-10 w-10 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-400/30 flex items-center justify-center">
              <Scale className="h-5 w-5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            </div>
            <h3 className="font-display text-lg font-bold text-slate-950 dark:text-white">
              {stCopy.card1Title}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {stCopy.card1Desc}
            </p>
          </GlassCard>

          <GlassCard tilt className="p-6 space-y-3">
            <div className="h-10 w-10 rounded-xl bg-sky-50 dark:bg-sky-500/15 border border-sky-200 dark:border-sky-400/30 flex items-center justify-center">
              <Lock className="h-5 w-5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
            </div>
            <h3 className="font-display text-lg font-bold text-slate-950 dark:text-white">
              {stCopy.card2Title}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {stCopy.card2Desc}
            </p>
          </GlassCard>

          <GlassCard tilt className="p-6 space-y-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-400/30 flex items-center justify-center">
              <Eye className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            </div>
            <h3 className="font-display text-lg font-bold text-slate-950 dark:text-white">
              {stCopy.card3Title}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {stCopy.card3Desc}
            </p>
          </GlassCard>
        </div>
      </section>

      <section className="py-12 sm:py-14 px-4 sm:px-6 max-w-5xl mx-auto">
        <GlassCard strong className="p-6 sm:p-12 text-center">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-950 dark:text-white">
            {stCopy.ctaTitle}
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-xl mx-auto">
            {stCopy.ctaDesc}
          </p>
          <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
            <MagneticButton variant="primary" size="lg" onClick={handleStart}>
              {lCopy.launchBtn}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </MagneticButton>
            <MagneticButton variant="secondary" size="lg" onClick={() => openAuthModal('login')}>
              {lCopy.signInCreateBtn}
            </MagneticButton>
          </div>
        </GlassCard>
      </section>

      <footer className="border-t border-slate-200/80 dark:border-white/10 mt-8 py-10 px-4 sm:px-6 max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
        <BrandLogo />
        <p className="text-center">
          {lCopy.footerDesc}
        </p>
        <p>© {CURRENT_YEAR} TruthLens AI</p>
      </footer>
    </>
  );
}
