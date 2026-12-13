import { BarChart3, Check, LogOut, Moon, Orbit, Sparkles, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GlassCard } from '../components/ui/GlassCard';
import { UI_COPY } from '../i18n/uiCopy';
import { type BenchmarkReport, fetchBenchmarkMetrics } from '../services/analysisService';
import { useAppStore } from '../store/useAppStore';
import type { EffectsIntensity, UILanguage } from '../types/satyacheck';

export function SettingsPage() {
  const navigate = useNavigate();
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
  const logout = useAppStore((s) => s.logout);

  const [metrics, setMetrics] = useState<BenchmarkReport | null>(null);
  const [displayName, setDisplayName] = useState(user?.name || '');
  const [savedName, setSavedName] = useState(false);

  const sCopy = UI_COPY[uiLanguage].settings;
  const lCopy = UI_COPY[uiLanguage].learn;

  useEffect(() => {
    fetchBenchmarkMetrics().then(setMetrics);
  }, []);

  const handleSaveName = async () => {
    if (!displayName.trim()) return;
    await updateProfileName(displayName);
    setSavedName(true);
    setTimeout(() => setSavedName(false), 2000);
  };

  const handleLogout = async () => {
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
    <div className="w-full max-w-4xl mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-6 min-w-0">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
          {sCopy.title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          {sCopy.themeDesc}
        </p>
      </div>

      {/* Account & Profile Card */}
      <GlassCard strong className="p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                referrerPolicy="no-referrer"
                className="h-14 w-14 rounded-2xl object-cover border border-slate-200 dark:border-white/20 shadow-sm"
              />
            ) : (
              <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-sky-500 to-emerald-500 text-white font-display text-xl font-bold flex items-center justify-center shadow-sm">
                {initials}
              </div>
            )}
            <div>
              <span className="inline-block rounded-full bg-sky-50 dark:bg-sky-500/15 border border-sky-200 dark:border-sky-400/30 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300 mb-1 capitalize">
                {user?.isGuest ? 'Guest session' : `Firebase · ${user?.provider || 'Email'}`}
              </span>
              <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                {user?.name || 'Guest Explorer'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {user?.email || 'guest@truthlens.ai'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="min-h-[40px] px-4 rounded-xl bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 border border-rose-200 dark:border-rose-400/30 text-xs font-semibold text-rose-700 dark:text-rose-200 inline-flex items-center gap-2 self-start cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            {user?.isGuest ? sCopy.signInFull : sCopy.signOut}
          </button>
        </div>

        <div className="pt-4 border-t border-slate-200/80 dark:border-white/10 flex flex-col sm:flex-row gap-3 sm:items-end">
          <div className="flex-1 min-w-0">
            <label
              htmlFor="settings-display-name"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              {sCopy.displayNameTitle}
            </label>
            <input
              id="settings-display-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full min-h-[42px] rounded-xl bg-white dark:bg-slate-950/75 border border-slate-200 dark:border-white/15 px-3.5 text-sm text-slate-900 dark:text-white focus:border-sky-500 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={handleSaveName}
            className="min-h-[42px] px-5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            {savedName && <Check className="h-3.5 w-3.5 text-emerald-400 dark:text-emerald-600" />}
            {savedName ? sCopy.saved : sCopy.save}
          </button>
        </div>
      </GlassCard>

      {/* Preferences */}
      <GlassCard strong className="p-4 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {sCopy.themeTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {sCopy.themeDesc}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 cursor-pointer ${theme === 'light'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white dark:bg-white/10 border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200'
                }`}
            >
              <Sun className="h-3.5 w-3.5" />
              {sCopy.light}
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 cursor-pointer ${theme === 'dark'
                ? 'bg-white text-slate-950 border-white'
                : 'bg-white dark:bg-white/10 border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200'
                }`}
            >
              <Moon className="h-3.5 w-3.5" />
              {sCopy.dark}
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-5 border-t border-slate-200/80 dark:border-white/10">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {sCopy.langTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {sCopy.langDesc}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['en', 'English'],
                ['hi', 'हिंदी'],
                ['mr', 'मराठी'],
              ] as [UILanguage, string][]
            ).map(([code, label]) => (
              <button
                key={code}
                type="button"
                onClick={() => setUILanguage(code)}
                className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold border cursor-pointer ${uiLanguage === code
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 border-slate-900 dark:border-white'
                  : 'bg-white dark:bg-white/10 border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200'
                  }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-5 border-t border-slate-200/80 dark:border-white/10">
          <div className="flex items-start gap-2.5 min-w-0">
            <Sparkles className="h-4 w-4 text-sky-500 mt-0.5 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                {sCopy.particlesTitle}
              </h3>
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

        <div className="flex items-center justify-between gap-3 pt-5 border-t border-slate-200/80 dark:border-white/10">
          <div className="flex items-start gap-2.5 min-w-0">
            <Orbit className="h-4 w-4 text-indigo-500 mt-0.5 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                {sCopy.interstellarTitle}
              </h3>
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

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-5 border-t border-slate-200/80 dark:border-white/10">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {sCopy.densityTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {sCopy.densityDesc}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(['high', 'balanced', 'minimal'] as EffectsIntensity[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setEffectsIntensity(lvl)}
                className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold border cursor-pointer ${effectsIntensity === lvl
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 border-slate-900 dark:border-white'
                  : 'bg-white dark:bg-white/10 border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200'
                  }`}
              >
                {lvl === 'high' ? sCopy.high : lvl === 'balanced' ? sCopy.balanced : sCopy.minimal}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-5 border-t border-slate-200/80 dark:border-white/10">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {sCopy.motionTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {sCopy.motionDesc}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={reducedMotion}
            onClick={() => setReducedMotion(!reducedMotion)}
            className={`relative h-6 w-11 rounded-full transition-colors cursor-pointer shrink-0 ${reducedMotion ? 'bg-slate-900 dark:bg-sky-400' : 'bg-slate-300 dark:bg-white/20'
              }`}
          >
            <span
              className={`block h-4 w-4 rounded-full bg-white shadow transition-transform ${reducedMotion ? 'translate-x-6' : 'translate-x-1'
                }`}
            />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-5 border-t border-slate-200/80 dark:border-white/10">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {sCopy.storedChecksTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {sCopy.storedChecksDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={clearHistory}
            className="min-h-[36px] px-4 rounded-xl bg-white dark:bg-white/10 border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
          >
            {sCopy.clearAll}
          </button>
        </div>
      </GlassCard>

      {metrics && (
        <GlassCard strong className="p-4 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                {lCopy.benchmarkHeading}
              </h2>
            </div>
            <span className="rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-400/30 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
              Overall CV: {metrics.overallAccuracyPct}%
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
            {[
              { name: 'Text CV', val: `${metrics.text.accuracyPct}%` },
              { name: 'Link CV', val: `${metrics.link.accuracyPct}%` },
              { name: 'Image ELA+ViT', val: `${metrics.image.accuracyPct}%` },
              { name: 'Audio Spoof', val: `${metrics.audio.accuracyPct}%` },
              { name: 'Video Face', val: `${metrics.video.accuracyPct}%` },
            ].map((m) => (
              <div
                key={m.name}
                className="rounded-xl bg-white/80 dark:bg-white/[0.05] border border-slate-200 dark:border-white/10 p-3"
              >
                <p className="font-display text-lg font-bold text-slate-950 dark:text-white tabular-nums">
                  {m.val}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{m.name}</p>
              </div>
            ))}
          </div>

          {metrics.neuralTraining && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-3 border-t border-slate-200/80 dark:border-white/10">
              {metrics.neuralTraining.text && (
                <div className="rounded-xl bg-white/75 dark:bg-slate-950/60 border border-slate-200 dark:border-white/10 p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      PyTorch ResidualMLP · Multilingual Text
                    </span>
                    <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                      AUC {metrics.neuralTraining.text.rocAuc ?? '—'}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">
                    Trained {metrics.neuralTraining.text.epochs} epochs on{' '}
                    {metrics.neuralTraining.text.trainSamples?.toLocaleString()} samples (Constraint@AAAI Hindi, IFND, & curated Indic corpus). Val Acc:{' '}
                    <strong>{metrics.neuralTraining.text.accuracyPct}%</strong> · Curated Indic:{' '}
                    <strong>{metrics.neuralTraining.text.curatedAccuracyPct}%</strong>
                  </p>
                  {metrics.neuralTraining.text.epochHistory && (
                    <div className="grid grid-cols-5 gap-1.5 text-center pt-1">
                      {metrics.neuralTraining.text.epochHistory.map((ep) => (
                        <div
                          key={ep.epoch}
                          className="rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200/70 dark:border-white/10 py-1.5 px-1"
                        >
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">Ep {ep.epoch}</p>
                          <p className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                            {ep.valAccuracy}%
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {metrics.neuralTraining.link && (
                <div className="rounded-xl bg-white/75 dark:bg-slate-950/60 border border-slate-200 dark:border-white/10 p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      PyTorch PhishingURLNet · Link Security
                    </span>
                    <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                      AUC {metrics.neuralTraining.link.rocAuc ?? '—'}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">
                    Trained {metrics.neuralTraining.link.epochs} epochs on{' '}
                    {metrics.neuralTraining.link.trainSamples?.toLocaleString()} URLs (UCI PhiUSIIL + Indian scam corpus). Val Acc:{' '}
                    <strong>{metrics.neuralTraining.link.accuracyPct}%</strong> · F1:{' '}
                    <strong>{metrics.neuralTraining.link.macroF1Pct}%</strong>
                  </p>
                  {metrics.neuralTraining.link.epochHistory && (
                    <div className="grid grid-cols-5 gap-1.5 text-center pt-1">
                      {metrics.neuralTraining.link.epochHistory.map((ep) => (
                        <div
                          key={ep.epoch}
                          className="rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200/70 dark:border-white/10 py-1.5 px-1"
                        >
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">Ep {ep.epoch}</p>
                          <p className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                            {ep.valAccuracy}%
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {metrics.neuralTraining.audio && (
                <div className="rounded-xl bg-white/75 dark:bg-slate-950/60 border border-slate-200 dark:border-white/10 p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      PyTorch AudioSpoofNet · Voice Cloning
                    </span>
                    <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                      AUC {metrics.neuralTraining.audio.rocAuc ?? '—'}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">
                    Trained {metrics.neuralTraining.audio.epochs} epochs on{' '}
                    {metrics.neuralTraining.audio.trainSamples?.toLocaleString()} clips (LFCC + Wav2Vec2-CNN over Human vs ElevenLabs/Polly/Hume). Val:{' '}
                    <strong>{metrics.neuralTraining.audio.accuracyPct}%</strong>
                    {typeof metrics.neuralTraining.audio.unseenEvalAccuracyPct === 'number'
                      ? ` · Unseen: ${metrics.neuralTraining.audio.unseenEvalAccuracyPct}%`
                      : ''}
                  </p>
                  {metrics.neuralTraining.audio.epochHistory && (
                    <div className="grid grid-cols-5 gap-1.5 text-center pt-1">
                      {metrics.neuralTraining.audio.epochHistory.map((ep) => (
                        <div
                          key={ep.epoch}
                          className="rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200/70 dark:border-white/10 py-1.5 px-1"
                        >
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">Ep {ep.epoch}</p>
                          <p className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                            {ep.valAccuracy}%
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </GlassCard>
      )}
    </div>
  );
}
