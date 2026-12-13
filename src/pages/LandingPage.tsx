import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { ArrowRight, AudioWaveform, LogIn, Newspaper, ScanFace, ShieldCheck, Sparkles } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { BentoDetect } from '../components/landing/BentoDetect';
import { SuiteShowcase } from '../components/landing/SuiteShowcase';
import { HowItWorks } from '../components/landing/HowItWorks';
import { LearnCarousel } from '../components/landing/LearnCarousel';
import { LiveMiniDemo } from '../components/landing/LiveMiniDemo';
import { Navbar } from '../components/landing/Navbar';
import { StatsAndSafety } from '../components/landing/StatsAndSafety';
import { MagneticButton } from '../components/ui/MagneticButton';
import { TRANSLATIONS } from '../i18n/translations';
import { UI_COPY } from '../i18n/uiCopy';
import { Phone3D } from '../scenes/Phone3D';
import { useAppStore } from '../store/useAppStore';

gsap.registerPlugin(ScrollTrigger);

const LANGUAGES = ['Hindi · हिंदी', 'Marathi · मराठी', 'English', 'Hinglish'];

export function LandingPage({ initialAuthPopup }: { initialAuthPopup?: 'login' | 'signup' }) {
  const navigate = useNavigate();
  const user = useAppStore((s) => s.user);
  const uiLanguage = useAppStore((s) => s.uiLanguage);
  const continueAsGuest = useAppStore((s) => s.continueAsGuest);
  const openAuthModal = useAppStore((s) => s.openAuthModal);
  const reducedMotion = useAppStore((s) => s.reducedMotion);
  const heroRef = useRef<HTMLDivElement | null>(null);

  const t = TRANSLATIONS[uiLanguage].hero;
  const lCopy = UI_COPY[uiLanguage].landing;

  useEffect(() => {
    if (initialAuthPopup && !user) {
      openAuthModal(initialAuthPopup);
    }
  }, [initialAuthPopup, user, openAuthModal]);

  useEffect(() => {
    if (reducedMotion) return;
    const lenis = new Lenis({
      duration: 1.05,
      easing: (tVal) => Math.min(1, 1.001 - Math.pow(2, -10 * tVal)),
      smoothWheel: true,
    });

    lenis.on('scroll', ScrollTrigger.update);

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [reducedMotion]);

  useEffect(() => {
    if (reducedMotion || !heroRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.hero-stagger', {
        y: 20,
        opacity: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, heroRef);
    return () => ctx.revert();
  }, [reducedMotion]);

  const handleTryTruthLens = async () => {
    if (!user) await continueAsGuest();
    navigate('/app/verify-news');
  };

  return (
    <div className="relative min-h-dvh-safe text-slate-900 dark:text-slate-100 overflow-x-clip">
      <Navbar />

      <main>
        {/* HERO SECTION */}
        <section
          ref={heroRef}
          className="relative min-h-[calc(100dvh-5.2rem)] flex items-center py-8 sm:py-12 px-4 sm:px-6 max-w-6xl mx-auto"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center w-full">
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-5 text-center lg:text-left min-w-0">
              <div className="hero-stagger inline-flex items-center gap-2 rounded-full glass-surface-strong px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-sky-200">
                <Sparkles className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                <span>{t.badge}</span>
              </div>

              <h1 className="hero-stagger font-display text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-slate-950 dark:text-white leading-[1.06]">
                {t.title1}{' '}
                <span className="text-gradient-brand">{t.title2}</span>
              </h1>

              <p className="hero-stagger text-base sm:text-[17px] text-slate-600 dark:text-slate-300 max-w-xl mx-auto lg:mx-0 leading-relaxed">
                {t.subtitle}
              </p>

              {/* Quick Suite Access Pills */}
              <div className="hero-stagger flex flex-wrap items-center justify-center lg:justify-start gap-2">
                {[
                  { label: lCopy.quickVerifyNews, icon: Newspaper, route: '/app/verify-news' },
                  { label: lCopy.quickDeepfake, icon: ScanFace, route: '/app/deepfake' },
                  { label: lCopy.quickFakeAudio, icon: AudioWaveform, route: '/app/fake-audio' },
                ].map((s) => {
                  const Icon = s.icon;
                  return (
                    <button
                      key={s.route}
                      type="button"
                      onClick={async () => {
                        if (!user) await continueAsGuest();
                        navigate(s.route);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-white/85 dark:bg-white/10 hover:bg-white dark:hover:bg-white/15 border border-slate-200/80 dark:border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-white shadow-xs transition cursor-pointer"
                    >
                      <Icon className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                      {s.label}
                    </button>
                  );
                })}
              </div>

              {/* Architecture Summary Card */}
              <div className="hero-stagger glass-surface rounded-2xl p-4 text-left max-w-xl mx-auto lg:mx-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-700 dark:text-sky-400 mb-1 flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {t.whyTitle}
                </p>
                <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t.whyDesc}
                </p>
              </div>

              {/* CTAs */}
              <div className="hero-stagger flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-1">
                <MagneticButton
                  variant="primary"
                  size="lg"
                  onClick={handleTryTruthLens}
                  className="w-full sm:w-auto"
                >
                  {user ? lCopy.openWorkspaceBtn : t.ctaPrimary}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </MagneticButton>
                {!user && (
                  <MagneticButton
                    variant="secondary"
                    size="lg"
                    onClick={() => openAuthModal('login')}
                    className="w-full sm:w-auto"
                  >
                    <LogIn className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                    {lCopy.signInCreateBtn}
                  </MagneticButton>
                )}
              </div>

              {/* Language Trust Strip */}
              <div
                className="hero-stagger pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-2"
                aria-label="Supported languages"
              >
                {LANGUAGES.map((lang) => (
                  <span
                    key={lang}
                    className="rounded-full bg-white/85 dark:bg-white/10 border border-slate-200/90 dark:border-white/15 px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-xs"
                  >
                    {lang}
                  </span>
                ))}
              </div>
            </div>

            {/* Right: Still 3D Hardware Phone with Fake WhatsApp Chat & Face Scan */}
            <div className="lg:col-span-6 flex items-center justify-center">
              <Phone3D />
            </div>
          </div>
        </section>

        <SuiteShowcase />
        <HowItWorks />
        <BentoDetect />
        <LearnCarousel />
        <LiveMiniDemo />
        <StatsAndSafety />
      </main>
    </div>
  );
}
