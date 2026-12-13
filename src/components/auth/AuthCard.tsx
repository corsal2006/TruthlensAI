import { motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Sparkles,
  X,
} from 'lucide-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UI_COPY } from '../../i18n/uiCopy';
import { authService } from '../../services/authService';
import { useAppStore } from '../../store/useAppStore';
import { BrandLogo } from '../ui/BrandLogo';

interface AuthCardProps {
  initialTab?: 'login' | 'signup';
  onSuccess?: () => void;
  onUnlock?: () => void;
  onClose?: () => void;
}

function getPasswordStrength(password: string): { label: string; score: number; color: string } {
  if (!password) return { label: '', score: 0, color: 'bg-slate-200 dark:bg-white/10' };
  let score = 0;
  if (password.length >= 6) score++;
  if (password.length >= 10) score++;
  if (/[A-Z]/.test(password) && /[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 1) return { label: 'Weak', score: 25, color: 'bg-rose-500' };
  if (score === 2) return { label: 'Fair', score: 55, color: 'bg-amber-500' };
  if (score === 3) return { label: 'Good', score: 80, color: 'bg-sky-500' };
  return { label: 'Strong', score: 100, color: 'bg-emerald-500' };
}

export function AuthCard({
  initialTab = 'login',
  onSuccess,
  onUnlock,
  onClose,
}: AuthCardProps) {
  const [tab, setTab] = useState<'login' | 'signup'>(initialTab);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState<'email' | 'google' | 'guest' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [successDone, setSuccessDone] = useState(false);

  const emailRef = useRef<HTMLInputElement | null>(null);
  const navigate = useNavigate();

  const loginWithEmail = useAppStore((s) => s.loginWithEmail);
  const signUpWithEmail = useAppStore((s) => s.signUpWithEmail);
  const continueWithGoogle = useAppStore((s) => s.continueWithGoogle);
  const continueAsGuest = useAppStore((s) => s.continueAsGuest);
  const uiLanguage = useAppStore((s) => s.uiLanguage);
  const aCopy = UI_COPY[uiLanguage].auth;

  useEffect(() => {
    emailRef.current?.focus();
  }, [tab]);

  const strength = getPasswordStrength(password);

  const finishAuth = () => {
    setSuccessDone(true);
    onUnlock?.();
    window.setTimeout(() => {
      onSuccess?.();
      navigate('/app/verify-news');
    }, 380);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading('email');
    try {
      if (tab === 'login') {
        await loginWithEmail({ email, password });
      } else {
        await signUpWithEmail({ email, password, name });
      }
      finishAuth();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
      setLoading(null);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setInfoMsg(null);
    setLoading('google');
    try {
      await continueWithGoogle();
      finishAuth();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed. Please try again.');
      setLoading(null);
    }
  };

  const handleGuest = async () => {
    setError(null);
    setInfoMsg(null);
    setLoading('guest');
    try {
      await continueAsGuest();
      finishAuth();
    } catch {
      setError('Could not start guest session.');
      setLoading(null);
    }
  };

  const handleForgotPassword = async () => {
    setError(null);
    setInfoMsg(null);
    try {
      await authService.requestPasswordReset(email);
      setInfoMsg(`Password reset instructions sent to ${email} via Firebase Auth.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Enter your email address first.');
    }
  };

  return (
    <div className="relative w-full max-w-[412px] max-h-[calc(100dvh-2.5rem)] overflow-y-auto rounded-[26px] bg-white/98 dark:bg-[#1e1e1e]/98 border border-slate-200/90 dark:border-white/12 shadow-[0_32px_90px_-20px_rgba(15,23,42,0.42)]">
      {/* Clean non-overlapping modal header strip */}
      <div className="px-5 pt-4 pb-3 flex items-center justify-between gap-2 border-b border-slate-100 dark:border-white/8">
        <div className="min-w-0 flex-1">
          <BrandLogo showTagline={false} />
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/80 dark:border-emerald-400/25 px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
            <Lock className="h-3 w-3 shrink-0" />
            Firebase Auth
          </span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sign-in popup"
              className="h-8 w-8 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-4">
        <div className="text-center space-y-1">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-950 dark:text-white tracking-tight">
            {tab === 'login' ? aCopy.welcome : aCopy.createTitle}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
            {tab === 'login' ? aCopy.loginSub : aCopy.signupSub}
          </p>
        </div>

        {/* Log in / Sign up Segmented Control */}
        <div
          className="relative grid grid-cols-2 rounded-full bg-slate-100 dark:bg-white/8 p-1 border border-slate-200/70 dark:border-white/10"
          role="tablist"
          aria-label="Authentication mode"
        >
          {(['login', 'signup'] as const).map((mode) => {
            const active = tab === mode;
            return (
              <button
                key={mode}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setTab(mode);
                  setError(null);
                  setInfoMsg(null);
                }}
                className={`relative z-10 min-h-[36px] rounded-full text-xs font-semibold transition-colors cursor-pointer ${active
                  ? 'text-slate-950 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                  }`}
              >
                {active && (
                  <motion.span
                    layoutId="auth-popup-tab-pill"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-white dark:bg-[#2d2d2d] -z-10 shadow-xs border border-slate-200/70 dark:border-white/10"
                  />
                )}
                {mode === 'login' ? aCopy.loginTab : aCopy.signupTab}
              </button>
            );
          })}
        </div>

        {successDone ? (
          <div className="py-10 text-center space-y-3">
            <div className="mx-auto h-12 w-12 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-400/30 flex items-center justify-center">
              <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="font-display text-lg font-bold text-slate-950 dark:text-white">
              {aCopy.signedInTitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {aCopy.openingWorkspace}
            </p>
          </div>
        ) : (
          <>
            {/* Google OAuth Primary Pill (ChatGPT Auth Pattern) */}
            <button
              type="button"
              onClick={handleGoogle}
              disabled={loading !== null}
              className="w-full min-h-[44px] rounded-full bg-white dark:bg-white/8 hover:bg-slate-50 dark:hover:bg-white/14 border border-slate-200 dark:border-white/15 px-4 flex items-center justify-center gap-2.5 text-sm font-semibold text-slate-800 dark:text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              {loading === 'google' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.5 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
                  />
                  <path
                    fill="#34A853"
                    d="M3.6 7.3l3.2 2.3C7.7 7.6 9.7 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.5 14.6 2.5 12 2.5c-3.7 0-6.9 2.1-8.4 4.8z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M12 21.5c2.5 0 4.6-.8 6.2-2.2l-2.9-2.4c-.8.5-1.9.9-3.3.9-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.5c1.5 3.1 4.8 5.3 8.8 5.3z"
                  />
                  <path
                    fill="#4285F4"
                    d="M21.1 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.3 1.4-1.1 2.4-2.2 3.1l2.9 2.4c1.7-1.6 2.9-3.9 2.9-7.8z"
                  />
                </svg>
              )}
              {aCopy.continueGoogle}
            </button>

            <div className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-wider text-slate-400">
              <div className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
              <span>{aCopy.orLabel}</span>
              <div className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
              {tab === 'signup' && (
                <div>
                  <label
                    htmlFor="popup-auth-name"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    {aCopy.fullNameLabel}
                  </label>
                  <input
                    id="popup-auth-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={aCopy.fullNamePlaceholder}
                    className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#2a2a2a] border border-slate-200 dark:border-white/12 px-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-slate-900 dark:focus:border-white focus:outline-none transition-colors"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="popup-auth-email"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  {aCopy.emailLabel}
                </label>
                <input
                  ref={emailRef}
                  id="popup-auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#2a2a2a] border border-slate-200 dark:border-white/12 px-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-slate-900 dark:focus:border-white focus:outline-none transition-colors"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="popup-auth-password"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    {aCopy.passwordLabel}
                  </label>
                  {tab === 'login' && (
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                    >
                      {aCopy.forgotPwd}
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="popup-auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#2a2a2a] border border-slate-200 dark:border-white/12 pl-3.5 pr-11 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-slate-900 dark:focus:border-white focus:outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                {tab === 'signup' && password.length > 0 && (
                  <div className="mt-2 space-y-1">
                    <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${strength.color}`}
                        style={{ width: `${strength.score}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Password strength:{' '}
                      <span className="font-semibold text-slate-800 dark:text-white">
                        {strength.label}
                      </span>
                    </p>
                  </div>
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/35 px-3 py-2 text-xs text-rose-700 dark:text-rose-200"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-500" />
                  <span className="overflow-wrap-anywhere">{error}</span>
                </div>
              )}

              {infoMsg && (
                <div
                  role="status"
                  className="rounded-xl bg-sky-50 dark:bg-sky-500/15 border border-sky-200 dark:border-sky-400/30 px-3 py-2 text-xs text-sky-800 dark:text-sky-200"
                >
                  {infoMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={loading !== null}
                className="w-full min-h-[44px] rounded-full bg-[#0d0d0d] dark:bg-white text-white dark:text-[#0d0d0d] font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90 transition cursor-pointer disabled:opacity-50"
              >
                {loading === 'email' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {tab === 'login' ? aCopy.continueBtn : aCopy.createAccountBtn}
                  </>
                ) : tab === 'login' ? (
                  aCopy.continueBtn
                ) : (
                  aCopy.createAccountBtn
                )}
              </button>
            </form>

            <button
              type="button"
              onClick={handleGuest}
              disabled={loading !== null}
              className="w-full min-h-[40px] rounded-full bg-slate-100 dark:bg-white/6 hover:bg-slate-200/70 dark:hover:bg-white/10 px-4 flex items-center justify-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
            >
              {loading === 'guest' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              )}
              {aCopy.continueGuest}
              <span className="rounded-full bg-white dark:bg-[#2a2a2a] border border-slate-200 dark:border-white/12 px-2 py-0.5 text-[10px] text-slate-600 dark:text-slate-300">
                {aCopy.freeChecksSuffix}
              </span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
