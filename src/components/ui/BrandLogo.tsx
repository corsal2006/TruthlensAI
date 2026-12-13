import { Link } from 'react-router-dom';

interface BrandLogoProps {
  to?: string;
  compact?: boolean;
  showTagline?: boolean;
}

export function BrandLogo({ to = '/', compact = false, showTagline = true }: BrandLogoProps) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-xl py-0.5 pr-1 min-w-0 max-w-full"
      aria-label="TruthLens AI home"
    >
      <span className="relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-white/15 shadow-xs transition-transform duration-200 group-hover:scale-105 shrink-0 p-1">
        <img
          src="/truthlens-logo.png"
          alt=""
          aria-hidden="true"
          className="h-full w-full object-contain"
        />
      </span>
      {!compact && (
        <span className="flex flex-col leading-none min-w-0">
          <span className="font-display text-[15.5px] sm:text-[17px] font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap truncate">
            Truth<span className="text-sky-600 dark:text-indigo-400">Lens</span>{' '}
            <span className="bg-gradient-to-r from-sky-500 to-violet-500 bg-clip-text text-transparent">
              AI
            </span>
          </span>
          {showTagline && (
            <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400 whitespace-nowrap">
              Verify First
            </span>
          )}
        </span>
      )}
    </Link>
  );
}
