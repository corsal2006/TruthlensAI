import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { TRANSLATIONS } from '../../i18n/translations';
import { useAppStore } from '../../store/useAppStore';

interface MorphAnalyzeButtonProps {
  loading: boolean;
  stage: string;
  disabled?: boolean;
  onClick: () => void;
}

export function MorphAnalyzeButton({
  loading,
  stage,
  disabled,
  onClick,
}: MorphAnalyzeButtonProps) {
  const uiLanguage = useAppStore((s) => s.uiLanguage);
  const label = TRANSLATIONS[uiLanguage].app.analyzeBtn;

  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      layout
      transition={{ type: 'spring', stiffness: 280, damping: 26 }}
      className={`relative min-h-[46px] px-6 py-2.5 font-semibold text-sm inline-flex items-center justify-center gap-2.5 cursor-pointer transition-all disabled:opacity-45 disabled:cursor-not-allowed ${
        loading
          ? 'rounded-full bg-sky-50 dark:bg-sky-500/20 border border-sky-200 dark:border-sky-400/35 text-sky-900 dark:text-sky-200 shadow-sm'
          : 'rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 hover:opacity-90 shadow-md'
      }`}
    >
      {loading ? (
        <>
          <motion.span
            animate={{
              scale: [1, 1.3, 0.9, 1.15, 1],
              borderRadius: ['40%', '55%', '35%', '50%', '40%'],
            }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            className="h-3.5 w-3.5 bg-sky-600 dark:bg-sky-400 shrink-0"
            aria-hidden="true"
          />
          <span className="truncate">{stage || 'Analyzing…'}</span>
        </>
      ) : (
        <>
          <span>{label}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </>
      )}
    </motion.button>
  );
}
