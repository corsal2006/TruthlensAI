import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TRANSLATIONS } from '../../i18n/translations';
import { UI_COPY } from '../../i18n/uiCopy';
import { useAppStore } from '../../store/useAppStore';
import type { UILanguage } from '../../types/satyacheck';
import { BrandLogo } from '../ui/BrandLogo';
import { MagneticButton } from '../ui/MagneticButton';

const LANG_OPTIONS: { code: UILanguage; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'hi', label: 'हिं' },
  { code: 'mr', label: 'मरा' },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const user = useAppStore((s) => s.user);
  const uiLanguage = useAppStore((s) => s.uiLanguage);
  const setUILanguage = useAppStore((s) => s.setUILanguage);
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const openAuthModal = useAppStore((s) => s.openAuthModal);
  const continueAsGuest = useAppStore((s) => s.continueAsGuest);

  const t = TRANSLATIONS[uiLanguage].nav;
  const uCopy = UI_COPY[uiLanguage];

  const navLinks = [
    { label: t.howItWorks, href: '#how-it-works' },
    { label: t.features, href: '#features' },
    { label: t.languages, href: '#languages' },
    { label: t.liveDemo, href: '#live-demo' },
    { label: t.safety, href: '#safety' },
  ];

  const handleTryFree = async () => {
    setMobileOpen(false);
    if (!user) {
      await continueAsGuest();
    }
    navigate('/app');
  };

  return (
    <header className="sticky top-0 z-40 w-full px-3 sm:px-6 pt-3">
      <nav
        aria-label="Primary navigation"
        className="glass-surface-strong mx-auto max-w-6xl rounded-2xl px-4 sm:px-5 h-15 flex items-center justify-between gap-2"
      >
        <BrandLogo />

        <ul className="hidden lg:flex items-center gap-6 text-[13.5px] font-medium text-slate-600 dark:text-slate-300">
          {navLinks.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="hover:text-slate-950 dark:hover:text-white transition-colors py-1.5 px-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          {/* Language Switcher EN / हिं / मरा */}
          <div
            className="hidden sm:inline-flex rounded-xl bg-slate-100/90 dark:bg-white/10 border border-slate-200/80 dark:border-white/15 p-0.5"
            role="group"
            aria-label="Language switcher"
          >
            {LANG_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setUILanguage(opt.code)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer min-h-[30px] ${
                  uiLanguage === opt.code
                    ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Light / Dark Space Mode Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Switch to Dark Space Mode' : 'Switch to Bright Mode'}
            title={theme === 'light' ? 'Dark Space 3D Mode' : 'Bright Glass Mode'}
            className="h-9 w-9 rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/10 text-slate-700 dark:text-amber-300 hover:bg-white dark:hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          <div className="hidden md:flex items-center gap-2">
            {user ? (
              <MagneticButton variant="primary" onClick={() => navigate('/app/verify-news')}>
                {t.openApp}
              </MagneticButton>
            ) : (
              <>
                <MagneticButton variant="ghost" onClick={() => openAuthModal('login')}>
                  {t.login}
                </MagneticButton>
                <MagneticButton variant="primary" onClick={() => openAuthModal('signup')}>
                  {uCopy.landing.signUpBtn}
                </MagneticButton>
                <MagneticButton variant="secondary" onClick={handleTryFree}>
                  {t.tryFree}
                </MagneticButton>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center h-10 w-10 rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/10 text-slate-800 dark:text-white transition-colors"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="md:hidden glass-surface-strong mx-auto max-w-6xl mt-2 rounded-2xl p-4 space-y-2"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-200/80 dark:border-white/10">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {uCopy.settings.langTitle}
              </span>
              <div className="inline-flex rounded-xl bg-slate-100 dark:bg-white/10 p-0.5">
                {LANG_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setUILanguage(opt.code)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                      uiLanguage === opt.code
                        ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="flex items-center min-h-[44px] px-3 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors"
              >
                {link.label}
              </a>
            ))}
            <div className="pt-3 mt-2 border-t border-slate-200/80 dark:border-white/10 flex flex-col gap-2">
              {user ? (
                <MagneticButton
                  variant="primary"
                  className="w-full"
                  onClick={() => {
                    setMobileOpen(false);
                    navigate('/app');
                  }}
                >
                  {t.openApp}
                </MagneticButton>
              ) : (
                <>
                  <MagneticButton
                    variant="secondary"
                    className="w-full"
                    onClick={() => {
                      setMobileOpen(false);
                      openAuthModal('login');
                    }}
                  >
                    {t.login}
                  </MagneticButton>
                  <MagneticButton variant="primary" className="w-full" onClick={handleTryFree}>
                    {t.tryFree}
                  </MagneticButton>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
