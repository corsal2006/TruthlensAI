import { motion, useMotionValue, useSpring } from 'framer-motion';
import { type ButtonHTMLAttributes, type ReactNode, useRef } from 'react';
import { useAppStore } from '../../store/useAppStore';

interface MagneticButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'md' | 'lg';
  className?: string;
}

export function MagneticButton({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled,
  ...rest
}: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const reducedMotion = useAppStore((s) => s.reducedMotion);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 320, damping: 24 });
  const springY = useSpring(y, { stiffness: 320, damping: 24 });

  const handleMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (reducedMotion || disabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    x.set(dx * 0.11);
    y.set(dy * 0.11);
  };

  const handleLeave = () => {
    x.set(0);
    y.set(0);
  };

  const baseStyles =
    'relative inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all duration-200 min-h-[44px] cursor-pointer select-none disabled:opacity-45 disabled:cursor-not-allowed';

  const variantStyles = {
    primary:
      'bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100 shadow-[0_12px_28px_-8px_rgba(15,23,42,0.35)]',
    secondary:
      'glass-surface-strong text-slate-900 dark:text-white hover:brightness-105',
    ghost:
      'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-900/5 dark:hover:bg-white/10 border border-transparent',
  }[variant];

  const sizeStyles = size === 'lg' ? 'px-6 py-3 text-[15px]' : 'px-4 py-2.5 text-sm';

  return (
    <motion.button
      ref={ref}
      style={reducedMotion ? undefined : { x: springX, y: springY }}
      whileTap={reducedMotion || disabled ? undefined : { scale: 0.97 }}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      disabled={disabled}
      className={`${baseStyles} ${variantStyles} ${sizeStyles} ${className}`}
      {...(rest as Record<string, unknown>)}
    >
      {children}
    </motion.button>
  );
}
