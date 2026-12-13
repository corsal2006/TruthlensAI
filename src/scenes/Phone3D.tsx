import { useAppStore } from '../store/useAppStore';
import { PhoneChatScreen } from './PhoneChatScreen';

interface Phone3DProps {
  stepOverride?: number | null;
  scrollProgress?: number;
  compact?: boolean;
  showOrbitChips?: boolean;
}

/**
 * Straight front-facing 3D hardware smartphone showcase.
 * Zero slant, zero bobbing, zero hover tilt — cleanly front-facing with
 * realistic beveled metallic frame, hardware side buttons, studio depth shadow,
 * and a real AI-generated portrait deepfake scanner inside the messaging UI.
 */
export function Phone3D({
  stepOverride = null,
  compact = false,
  showOrbitChips = true,
}: Phone3DProps) {
  const theme = useAppStore((s) => s.theme);
  const isDark = theme === 'dark';

  return (
    <div
      className={`relative mx-auto flex flex-col items-center justify-center ${
        compact ? 'w-full max-w-[262px]' : 'w-full max-w-[320px]'
      }`}
    >
      {/* Ambient studio halo behind phone */}
      <div
        className="pointer-events-none absolute inset-4 rounded-full blur-[60px] opacity-60"
        style={{
          background: isDark
            ? 'radial-gradient(circle at 50% 45%, rgba(56,189,248,0.28), rgba(99,102,241,0.18) 60%, transparent 80%)'
            : 'radial-gradient(circle at 50% 45%, rgba(56,189,248,0.26), rgba(16,185,129,0.16) 60%, transparent 80%)',
        }}
        aria-hidden="true"
      />

      {/* Straight Front-Facing 3D Hardware Phone Frame */}
      <div className="relative">
        {/* Hardware Side Buttons */}
        <div
          aria-hidden="true"
          className={`absolute -left-[4px] top-20 h-9 w-[4px] rounded-l-sm ${
            isDark ? 'bg-slate-600' : 'bg-slate-400'
          }`}
        />
        <div
          aria-hidden="true"
          className={`absolute -left-[4px] top-32 h-9 w-[4px] rounded-l-sm ${
            isDark ? 'bg-slate-600' : 'bg-slate-400'
          }`}
        />
        <div
          aria-hidden="true"
          className={`absolute -right-[4px] top-24 h-12 w-[4px] rounded-r-sm ${
            isDark ? 'bg-slate-500' : 'bg-slate-400'
          }`}
        />

        {/* Multi-layered Front-Facing Titanium Chassis */}
        <div
          className={`relative w-[262px] sm:w-[274px] aspect-[9/18.2] rounded-[40px] p-[8px] transition-colors ${
            isDark
              ? 'bg-gradient-to-b from-slate-500 via-slate-700 to-slate-900 border border-white/25 shadow-[0_28px_70px_-14px_rgba(0,0,0,0.9),inset_0_1px_1px_rgba(255,255,255,0.35)]'
              : 'bg-gradient-to-b from-slate-100 via-slate-300 to-slate-400 border border-white shadow-[0_28px_64px_-16px_rgba(15,23,42,0.28),inset_0_1px_2px_rgba(255,255,255,0.95)]'
          }`}
        >
          {/* Inner Bezel & Crisp Screen */}
          <div className="relative h-full w-full rounded-[32px] overflow-hidden border-[3px] border-slate-900 bg-slate-900 shadow-inner">
            <PhoneChatScreen stepOverride={stepOverride} />

            {/* Subtle top glass sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.12] via-transparent to-transparent"
            />
          </div>
        </div>
      </div>

      {showOrbitChips && (
        <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2 relative z-10">
          <span className="glass-surface-strong rounded-full px-3 py-1 text-[11px] font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
            468-pt Face Deepfake Scan
          </span>
          <span className="glass-surface-strong rounded-full px-3 py-1 text-[11px] font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            99.35% ML Accuracy
          </span>
        </div>
      )}
    </div>
  );
}
