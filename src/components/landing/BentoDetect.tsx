import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AudioLines, Database, FileSearch, Globe2, ImageIcon, Link2, ScanFace } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { LANDING_SECTION_COPY } from '../../i18n/landingCopy';
import { useAppStore } from '../../store/useAppStore';
import { GlassCard } from '../ui/GlassCard';

gsap.registerPlugin(ScrollTrigger);

export function BentoDetect() {
  const [sliderPos, setSliderPos] = useState(52);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useAppStore((s) => s.reducedMotion);
  const uiLanguage = useAppStore((s) => s.uiLanguage);
  const bCopy = LANDING_SECTION_COPY[uiLanguage].bento;

  useEffect(() => {
    if (reducedMotion || !gridRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.bento-card', {
        y: 26,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: gridRef.current,
          start: 'top 82%',
          once: true,
        },
      });
    }, gridRef);
    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section id="features" className="py-20 px-4 sm:px-6 max-w-6xl mx-auto">
      <div className="mb-10 max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400 mb-2">
          {bCopy.eyebrow}
        </p>
        <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-950 dark:text-white">
          {bCopy.title}
        </h2>
        <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400">
          {bCopy.subtitle}
        </p>
      </div>

      <div ref={gridRef} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-5">
        {/* 1. Fake news text & SHAP */}
        <GlassCard tilt className="bento-card lg:col-span-3 p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 text-sky-700 dark:text-sky-400 text-xs font-semibold uppercase tracking-wider mb-2.5">
              <FileSearch className="h-4 w-4" aria-hidden="true" />
              <span>{bCopy.textBadge}</span>
            </div>
            <h3 className="font-display text-xl font-bold text-slate-950 dark:text-white">
              {bCopy.textTitle}
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {bCopy.textDesc}
            </p>
          </div>
          <div className="rounded-xl bg-white/90 dark:bg-slate-950/75 border border-slate-200 dark:border-white/10 p-4 text-sm leading-relaxed text-slate-800 dark:text-slate-200 shadow-xs">
            “<span className="bg-rose-100 dark:bg-rose-500/25 border-b-2 border-rose-500 px-1 rounded font-medium">WHO ने घोषणा की</span> कि गरम नींबू पानी{' '}
            <span className="bg-amber-100 dark:bg-amber-500/25 border-b-2 border-amber-500 px-1 rounded font-medium">3 दिन में हर बीमारी</span>{' '}
            ठीक करता है।{' '}
            <span className="bg-rose-100 dark:bg-rose-500/25 border-b-2 border-rose-500 px-1 rounded font-medium">तुरंत शेयर करें!</span>”
          </div>
        </GlassCard>

        {/* 2. Edited screenshot ELA slider */}
        <GlassCard tilt className="bento-card lg:col-span-3 p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-sky-700 dark:text-sky-400 text-xs font-semibold uppercase tracking-wider mb-2.5">
              <ImageIcon className="h-4 w-4" aria-hidden="true" />
              <span>{bCopy.ocrBadge}</span>
            </div>
            <h3 className="font-display text-xl font-bold text-slate-950 dark:text-white">
              {bCopy.ocrTitle}
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {bCopy.ocrDesc}
            </p>
          </div>

          <div className="relative h-36 rounded-xl overflow-hidden border border-slate-200 dark:border-white/15 select-none bg-white dark:bg-slate-950 shadow-inner">
            <div className="absolute inset-0 flex flex-col justify-center px-4 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-950">
              <p className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Forwarded Notice
              </p>
              <p className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                “सरकारी आदेश: कल से सभी स्कूल बंद…”
              </p>
              <span className="mt-2 inline-block w-fit rounded bg-slate-200/80 dark:bg-white/10 px-2 py-0.5 text-[10px] font-medium text-slate-700 dark:text-slate-300">
                Patched date overlay detected
              </span>
            </div>

            <div
              className="absolute inset-0 bg-slate-900"
              style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
            >
              <div className="h-full w-full flex flex-col justify-center px-4">
                <p className="text-[10px] font-mono uppercase tracking-wider text-amber-300">
                  ELA Recompression Heatmap
                </p>
                <div className="mt-2 h-8 w-44 rounded bg-gradient-to-r from-rose-500 via-amber-400 to-rose-500 flex items-center px-2.5 text-[10px] font-bold text-slate-950 shadow">
                  94% compression anomaly
                </div>
              </div>
            </div>

            <div
              className="absolute top-0 bottom-0 w-0.5 bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.8)]"
              style={{ left: `${sliderPos}%` }}
            />
            <input
              type="range"
              min={12}
              max={88}
              value={sliderPos}
              onChange={(e) => setSliderPos(Number(e.target.value))}
              aria-label="Compare original screenshot and ELA heatmap"
              className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
            />
          </div>
        </GlassCard>

        {/* 3. Voice-clone audio */}
        <GlassCard tilt className="bento-card lg:col-span-2 p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <AudioLines className="h-4 w-4" aria-hidden="true" />
              <span>{bCopy.audioBadge}</span>
            </div>
            <h3 className="font-display text-lg font-bold text-slate-950 dark:text-white">
              {bCopy.audioTitle}
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {bCopy.audioDesc}
            </p>
          </div>
          <div className="flex items-end justify-between gap-1 h-14 px-3 py-2 rounded-xl bg-white/90 dark:bg-slate-950/75 border border-slate-200 dark:border-white/10">
            {[42, 72, 90, 58, 84, 92, 48, 38, 62, 36, 50, 32, 44, 28].map((h, i) => (
              <span
                key={i}
                className="w-1.5 rounded-full animate-pulse"
                style={{
                  height: `${h}%`,
                  background: i < 7 ? '#E11D48' : '#059669',
                  animationDelay: `${i * 90}ms`,
                }}
              />
            ))}
          </div>
        </GlassCard>

        {/* 4. Deepfake face scanning */}
        <GlassCard tilt className="bento-card lg:col-span-2 p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <ScanFace className="h-4 w-4" aria-hidden="true" />
              <span>{bCopy.faceBadge}</span>
            </div>
            <h3 className="font-display text-lg font-bold text-slate-950 dark:text-white">
              {bCopy.faceTitle}
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {bCopy.faceDesc}
            </p>
          </div>
          <div className="relative h-14 rounded-xl bg-slate-900 border border-slate-700 px-3 flex items-center justify-between overflow-hidden">
            <div className="flex items-center gap-2.5">
              <div className="relative h-10 w-10 rounded-lg border border-sky-400/75 overflow-hidden bg-slate-800 shrink-0">
                <img
                  src="/images/deepfake-anchor.jpg"
                  alt="AI human face mesh preview"
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <div>
                <p className="text-[11px] font-mono text-white font-semibold">468-PT MESH</p>
                <p className="text-[9.5px] font-mono text-emerald-400">{bCopy.faceReady}</p>
              </div>
            </div>
            <span className="rounded bg-rose-500/20 border border-rose-400/40 px-2 py-0.5 text-[10px] font-mono text-rose-200">
              AI Check
            </span>
          </div>
        </GlassCard>

        {/* 5. Phishing Link + Claim matching */}
        <GlassCard tilt className="bento-card lg:col-span-2 p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <Link2 className="h-4 w-4" aria-hidden="true" />
              <span>{bCopy.linkBadge}</span>
            </div>
            <h3 className="font-display text-lg font-bold text-slate-950 dark:text-white">
              {bCopy.linkTitle}
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {bCopy.linkDesc}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['Alt News', 'BOOM', 'Factly', 'PIB Fact Check'].map((src) => (
              <span
                key={src}
                className="rounded-lg bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-400/30 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 dark:text-emerald-200 inline-flex items-center gap-1"
              >
                <Database className="h-3 w-3" />
                {src}
              </span>
            ))}
          </div>
        </GlassCard>

        {/* 6. Regional languages strip */}
        <GlassCard
          id="languages"
          tilt
          className="bento-card md:col-span-2 lg:col-span-6 p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
        >
          <div className="max-w-xl">
            <div className="flex items-center gap-2 text-sky-700 dark:text-sky-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <Globe2 className="h-4 w-4" aria-hidden="true" />
              <span>{bCopy.multiBadge}</span>
            </div>
            <h3 className="font-display text-xl font-bold text-slate-950 dark:text-white">
              {bCopy.multiTitle}
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {bCopy.multiDesc}
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 w-full md:w-auto">
            {[
              { lang: 'हिंदी', sub: 'Hindi · 100%' },
              { lang: 'मराठी', sub: 'Marathi · 100%' },
              { lang: 'Hinglish', sub: 'Roman · 100%' },
              { lang: 'English', sub: 'EN · 95%' },
            ].map((item) => (
              <div
                key={item.sub}
                className="rounded-xl bg-white/85 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 px-4 py-2.5 text-center shadow-xs"
              >
                <p className="font-semibold text-slate-900 dark:text-white text-sm">{item.lang}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.sub}</p>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </section>
  );
}
