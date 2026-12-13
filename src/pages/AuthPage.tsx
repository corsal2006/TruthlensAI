import { ArrowLeft, Check } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthCard } from '../components/auth/AuthCard';

const AuthScene3D = lazy(() =>
  import('../scenes/AuthScene3D').then((m) => ({ default: m.AuthScene3D }))
);

export function AuthPage() {
  const [unlocked, setUnlocked] = useState(false);

  return (
    <main className="min-h-dvh-safe flex flex-col justify-center px-4 sm:px-6 py-8 max-w-5xl mx-auto">
      <div className="mb-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white py-1.5 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to TruthLens AI
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="hidden lg:flex lg:col-span-6 flex-col justify-between pr-4 space-y-5">
          <Suspense
            fallback={
              <div className="h-[300px] flex items-center justify-center text-xs text-slate-500">
                Loading 3D verification prism…
              </div>
            }
          >
            <AuthScene3D unlocked={unlocked} />
          </Suspense>

          <div className="space-y-4">
            <h2 className="font-display text-3xl font-bold text-slate-950 dark:text-white leading-tight">
              Clarity before every forward.
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-md">
              Inspect suspicious texts, phishing links, edited screenshots, voice notes, and
              deepfake face clips across Hindi, Marathi, English, and Hinglish.
            </p>
            <ul className="space-y-2.5 pt-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              {[
                '99.35% evaluated accuracy across multilingual & media forensics',
                'Matched debunks from Alt News, BOOM, Factly & PIB',
                'Privacy-first local storage with instant guest checks',
              ].map((line) => (
                <li key={line} className="flex items-center gap-2.5">
                  <span className="h-5 w-5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-400/30 flex items-center justify-center shrink-0">
                    <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                  </span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="lg:col-span-6 flex justify-center lg:justify-end">
          <AuthCard onUnlock={() => setUnlocked(true)} />
        </div>
      </div>
    </main>
  );
}
