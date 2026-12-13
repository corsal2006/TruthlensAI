import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Database,
  Globe,
  LogOut,
  Moon,
  Orbit,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UI_COPY } from '../../i18n/uiCopy';
import { useAppStore } from '../../store/useAppStore';
import type { EffectsIntensity, UILanguage } from '../../types/satyacheck';

type SettingsTab = 'general' | 'profile' | 'data';

export function UserSettingsModal() {
  const navigate = useNavigate();
  const isOpen = useAppStore((s) => s.isSettingsModalOpen);
  const close = useAppStore((s) => s.closeSettingsModal);
  const user = useAppStore((s) => s.user);
  const updateProfileName = useAppStore((s) => s.updateProfileName);
  const uiLanguage = useAppStore((s) => s.uiLanguage);
  const setUILanguage = useAppStore((s) => s.setUILanguage);
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const effectsIntensity = useAppStore((s) => s.effectsIntensity);
  const setEffectsIntensity = useAppStore((s) => s.setEffectsIntensity);
  const particlesEnabled = useAppStore((s) => s.particlesEnabled);
  const setParticlesEnabled = useAppStore((s) => s.setParticlesEnabled);
  const interstellarEnabled = useAppStore((s) => s.interstellarEnabled);
  const setInterstellarEnabled = useAppStore((s) => s.setInterstellarEnabled);
  const reducedMotion = useAppStore((s) => s.reducedMotion);
  const setReducedMotion = useAppStore((s) => s.setReducedMotion);
  const clearHistory = useAppStore((s) => s.clearHistory);
  const history = useAppStore((s) => s.history);
  const cloudSyncStatus = useAppStore((s) => s.cloudSyncStatus);
  const logout = useAppStore((s) => s.logout);
  const openAuthModal = useAppStore((s) => s.openAuthModal);

  const [tab, setTab] = useState<SettingsTab>('general');
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [savedName, setSavedName] = useState(false);

  const sCopy = UI_COPY[uiLanguage].settings;

  const nameInput = nameDraft ?? (user?.name || '');

  const handleClose = () => {
    setNameDraft(null);
    close();
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNameDraft(null);
        close();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, close]);

  const handleSaveName = async () => {
    if (!nameInput.trim()) return;
    await updateProfileName(nameInput.trim());
    setNameDraft(null);
    setSavedName(true);
    window.setTimeout(() => setSavedName(false), 1800);
  };

  const handleLogout = async () => {
    close();
    await logout();
    navigate('/login');
  };

  const initials = (user?.name || 'Guest')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          role="dialog"
          aria-modal="true"
          aria-label="User Settings"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[680px] rounded-3xl bg-white dark:bg-[#212121] border border-slate-200 dark:border-white/12 shadow-2xl overflow-hidden flex flex-col max-h-[88dvh]"
          >
            {/* Header */}
            <div className="px-4 sm:px-6 py-4 border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between shrink-0">
              <h2 className="font-display text-base font-semibold text-slate-950 dark:text-white">
                {sCopy.title}
              </h2>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close settings"
                className="h-8 w-8 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-center text-slate-500 dark:text-slate-400 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex flex-col sm:flex-row flex-1 min-h-0 overflow-y-auto">
              {/* Left Tab Rail */}
              <nav
                aria-label="Settings sections"
                className="sm:w-48 shrink-0 border-b sm:border-b-0 sm:border-r border-slate-200/80 dark:border-white/10 p-3 flex sm:flex-col gap-1 overflow-x-auto"
              >
                {(
                  [
                    { id: 'general', label: sCopy.general, icon: Sliders },
                    { id: 'profile', label: sCopy.account, icon: UserIcon },
                    { id: 'data', label: sCopy.dataHistory, icon: Database },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                        active
                          ? 'bg-slate-100 dark:bg-white/12 text-slate-950 dark:text-white font-semibold'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/6'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>

              {/* Right Content */}
              <div className="flex-1 p-4 sm:p-6 space-y-5 min-w-0 overflow-y-auto">
                {tab === 'general' && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/70 dark:border-white/10">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-white">{sCopy.themeTitle}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {sCopy.themeDesc}
                        </p>
                      </div>
                      <div className="inline-flex rounded-xl bg-slate-100 dark:bg-[#2a2a2a] p-1 border border-slate-200/80 dark:border-white/10">
                        <button
                          type="button"
                          onClick={() => setTheme('light')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                            theme === 'light'
                              ? 'bg-white text-slate-950 shadow-xs'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          <Sun className="h-3.5 w-3.5" />
                          {sCopy.light}
                        </button>
                        <button
                          type="button"
                          onClick={() => setTheme('dark')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                            theme === 'dark'
                              ? 'bg-[#383838] text-white shadow-xs'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          <Moon className="h-3.5 w-3.5" />
                          {sCopy.dark}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/70 dark:border-white/10">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <Globe className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-white">
                            {sCopy.langTitle}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {sCopy.langDesc}
                          </p>
                        </div>
                      </div>
                      <select
                        aria-label={sCopy.langTitle}
                        value={uiLanguage}
                        onChange={(e) => setUILanguage(e.target.value as UILanguage)}
                        className="rounded-xl bg-slate-50 dark:bg-[#2a2a2a] border border-slate-200 dark:border-white/12 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none cursor-pointer"
                      >
                        <option value="en">English</option>
                        <option value="hi">हिंदी (Hindi)</option>
                        <option value="mr">मराठी (Marathi)</option>
                      </select>
                    </div>

                    <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200/70 dark:border-white/10">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <Sparkles className="h-4 w-4 text-sky-500 mt-0.5 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-white">
                            {sCopy.particlesTitle}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {sCopy.particlesDesc}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-label={sCopy.particlesTitle}
                        aria-checked={particlesEnabled}
                        onClick={() => setParticlesEnabled(!particlesEnabled)}
                        className={`relative h-6 w-11 rounded-full transition-colors cursor-pointer shrink-0 ${
                          particlesEnabled ? 'bg-sky-600' : 'bg-slate-300 dark:bg-white/20'
                        }`}
                      >
                        <span
                          className={`block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                            particlesEnabled ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200/70 dark:border-white/10">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <Orbit className="h-4 w-4 text-indigo-500 mt-0.5 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-white">
                            {sCopy.interstellarTitle}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {sCopy.interstellarDesc}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-label={sCopy.interstellarTitle}
                        aria-checked={interstellarEnabled}
                        onClick={() => setInterstellarEnabled(!interstellarEnabled)}
                        className={`relative h-6 w-11 rounded-full transition-colors cursor-pointer shrink-0 ${
                          interstellarEnabled ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-white/20'
                        }`}
                      >
                        <span
                          className={`block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                            interstellarEnabled ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/70 dark:border-white/10">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-white">
                          {sCopy.densityTitle}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {sCopy.densityDesc}
                        </p>
                      </div>
                      <select
                        aria-label={sCopy.densityTitle}
                        value={effectsIntensity}
                        onChange={(e) => setEffectsIntensity(e.target.value as EffectsIntensity)}
                        className="rounded-xl bg-slate-50 dark:bg-[#2a2a2a] border border-slate-200 dark:border-white/12 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none cursor-pointer capitalize"
                      >
                        <option value="high">{sCopy.high}</option>
                        <option value="balanced">{sCopy.balanced}</option>
                        <option value="minimal">{sCopy.minimal}</option>
                      </select>
                    </div>

                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-medium text-slate-900 dark:text-white">
                          {sCopy.motionTitle}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {sCopy.motionDesc}
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={reducedMotion}
                        onClick={() => setReducedMotion(!reducedMotion)}
                        className={`relative h-6 w-11 rounded-full transition-colors cursor-pointer shrink-0 ${
                          reducedMotion ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-white/20'
                        }`}
                      >
                        <span
                          className={`block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                            reducedMotion ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                )}

                {tab === 'profile' && (
                  <div className="space-y-5">
                    <div className="flex items-center gap-3.5 pb-4 border-b border-slate-200/70 dark:border-white/10">
                      {user?.avatarUrl ? (
                        <img
                          src={user.avatarUrl}
                          alt={user.name}
                          referrerPolicy="no-referrer"
                          className="h-12 w-12 rounded-full object-cover border border-slate-200 dark:border-white/15"
                        />
                      ) : (
                        <div className="h-12 w-12 rounded-full bg-gradient-to-br from-emerald-500 to-sky-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                          {initials || 'U'}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-950 dark:text-white truncate">
                          {user?.name || 'Guest Explorer'}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {user?.email || 'guest@truthlens.ai'}
                        </p>
                      </div>
                      <span className="rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-400/25 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 capitalize">
                        {user?.isGuest ? 'Guest' : user?.provider || 'Email'}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <label
                        htmlFor="modal-display-name"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        {sCopy.displayNameTitle}
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="modal-display-name"
                          type="text"
                          value={nameInput}
                          onChange={(e) => setNameDraft(e.target.value)}
                          className="flex-1 min-w-0 min-h-[40px] rounded-xl bg-slate-50 dark:bg-[#2a2a2a] border border-slate-200 dark:border-white/12 px-3.5 text-sm text-slate-900 dark:text-white focus:border-slate-900 dark:focus:border-white focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleSaveName}
                          className="min-h-[40px] px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                        >
                          {savedName && <Check className="h-3.5 w-3.5 text-emerald-400 dark:text-emerald-600" />}
                          {savedName ? sCopy.saved : sCopy.save}
                        </button>
                      </div>
                    </div>

                    <div className="pt-2 flex flex-wrap gap-2">
                      {user?.isGuest && (
                        <button
                          type="button"
                          onClick={() => {
                            close();
                            openAuthModal('login');
                          }}
                          className="min-h-[40px] px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold cursor-pointer"
                        >
                          {sCopy.signInFull}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="min-h-[40px] px-4 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/25 text-xs font-semibold text-rose-700 dark:text-rose-200 inline-flex items-center gap-2 cursor-pointer"
                      >
                        <LogOut className="h-4 w-4" />
                        {sCopy.signOut}
                      </button>
                    </div>
                  </div>
                )}

                {tab === 'data' && (
                  <div className="space-y-5">
                    <div className="rounded-2xl bg-slate-50 dark:bg-[#2a2a2a] border border-slate-200/80 dark:border-white/10 p-4 flex items-start gap-3">
                      <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <div className="space-y-1 text-xs">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {sCopy.storedChecksTitle} ({history.length} · {cloudSyncStatus})
                        </p>
                        <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                          {sCopy.storedChecksDesc}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-medium text-slate-900 dark:text-white">
                          {sCopy.clearAll}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {sCopy.storedChecksDesc}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={clearHistory}
                        disabled={history.length === 0}
                        className="min-h-[38px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {history.length === 0 ? sCopy.cleared : `${sCopy.clearAll} (${history.length})`}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
