import { type HTMLAttributes, type ReactNode, useRef, useState } from 'react';
import { useAppStore } from '../../store/useAppStore';

interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  tilt?: boolean;
  strong?: boolean;
  className?: string;
}

export function GlassCard({
  children,
  tilt = false,
  strong = false,
  className = '',
  style,
  ...rest
}: GlassCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [transform, setTransform] = useState('perspective(1050px) rotateX(0deg) rotateY(0deg)');
  const reducedMotion = useAppStore((s) => s.reducedMotion);
  const effectsIntensity = useAppStore((s) => s.effectsIntensity);

  const allowTilt = tilt && !reducedMotion && effectsIntensity !== 'minimal';

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!allowTilt || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    const rotX = (-y * 4.5).toFixed(2);
    const rotY = (x * 4.5).toFixed(2);
    setTransform(`perspective(1050px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateY(-2px)`);
  };

  const handleMouseLeave = () => {
    if (!allowTilt) return;
    setTransform('perspective(1050px) rotateX(0deg) rotateY(0deg) translateY(0px)');
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`${strong ? 'glass-surface-strong' : 'glass-surface'} rounded-2xl transition-all duration-300 ease-out ${className}`}
      style={{
        transform: allowTilt ? transform : undefined,
        ...style,
      }}
      {...rest}
    >
      {children}
    </div>
  );
}
