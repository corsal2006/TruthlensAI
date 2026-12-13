import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Cpu, Forward, ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { LANDING_SECTION_COPY } from '../../i18n/landingCopy';
import { UI_COPY } from '../../i18n/uiCopy';
import { Phone3D } from '../../scenes/Phone3D';
import { useAppStore } from '../../store/useAppStore';

gsap.registerPlugin(ScrollTrigger);

const STEP_ICONS = [Forward, Cpu, ShieldCheck] as const;

export function HowItWorks() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [activeStep, setActiveStep] = useState(0);
  const reducedMotion = useAppStore((s) => s.reducedMotion);
  const uiLanguage = useAppStore((s) => s.uiLanguage);
  const lCopy = UI_COPY[uiLanguage].landing;
  const steps = LANDING_SECTION_COPY[uiLanguage].how.steps.map((st, idx) => ({
    ...st,
    icon: STEP_ICONS[idx] ?? ShieldCheck,
  }));

  useEffect(() => {
    if (reducedMotion || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        ScrollTrigger.create({
          trigger: sectionRef.current,
          start: 'top 10%',
          end: '+=850',
          pin: true,
          scrub: true,
          onUpdate: (self) => {
            const p = self.progress;
            setActiveStep(p < 0.33 ? 0 : p < 0.67 ? 1 : 2);
          },
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      className="relative py-16 lg:py-24 px-4 sm:px-6 max-w-6xl mx-auto"
    >
      <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-sky-600 dark:text-sky-400 mb-2">
            {lCopy.howEyebrow}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-950 dark:text-white">
            {lCopy.howTitle}
          </h2>
        </div>
        <p className="max-w-md text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          {lCopy.howSub}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7 space-y-3.5">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            const isActive = activeStep === idx;
            return (
              <button
                key={step.number}
                type="button"
                onClick={() => setActiveStep(idx)}
                className={`w-full text-left rounded-2xl p-5 sm:p-6 transition-all duration-200 border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                  isActive
                    ? 'glass-surface-strong border-sky-300 dark:border-sky-400/40 shadow-[0_24px_48px_-14px_rgba(2,132,199,0.16)]'
                    : 'bg-white/45 dark:bg-white/[0.03] border-slate-200/70 dark:border-white/10 opacity-75 hover:opacity-100'
                }`}
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                      isActive
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-md'
                        : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-mono font-semibold text-sky-600 dark:text-sky-400">
                        {step.number}
                      </span>
                      <h3 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                        {step.title}
                      </h3>
                    </div>
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                      {step.subtitle}
                    </p>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-5 flex flex-col items-center">
          <Phone3D stepOverride={activeStep} compact showOrbitChips={false} />
          <div className="mt-4 flex items-center justify-center gap-2">
            {steps.map((s, idx) => (
              <button
                key={s.number}
                type="button"
                onClick={() => setActiveStep(idx)}
                aria-label={`Step ${idx + 1}: ${s.title}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  activeStep === idx
                    ? 'w-8 bg-slate-900 dark:bg-white'
                    : 'w-2 bg-slate-300 dark:bg-white/25'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
