import { useEffect, useRef } from 'react';
import { useAppStore } from '../store/useAppStore';
import type { EffectsIntensity, ThemeMode } from '../types/satyacheck';

/**
 * Dual-Layer Space & Particles Canvas:
 *   1. Interstellar Space Field (`interstellarEnabled`): 3D warped drifting starfield,
 *      twinkle flares, and cosmic nebulae across Light & Dark themes.
 *   2. Ambient Particles (`particlesEnabled`): Floating luminous bokeh/plasma particles
 *      and subtle constellation filaments responding softly to cursor parallax.
 * Each layer can be toggled independently in Settings, and both render harmoniously
 * across the Landing Page AND Main Workspace (`/app/*`).
 */
function CosmicSpaceCanvas({
  theme,
  intensity,
  particlesEnabled,
  interstellarEnabled,
  reducedMotion,
}: {
  theme: ThemeMode;
  intensity: EffectsIntensity;
  particlesEnabled: boolean;
  interstellarEnabled: boolean;
  reducedMotion: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    const isDark = theme === 'dark';

    const scaleFactor =
      intensity === 'minimal' ? 0.35 : intensity === 'balanced' ? 0.65 : 1.0;

    // Layer 1: Interstellar 3D Stars
    const starCount = interstellarEnabled
      ? Math.round((width < 768 ? 720 : 1900) * scaleFactor)
      : 0;

    const stars = Array.from({ length: starCount }, (_, idx) => {
      const darkHue =
        idx % 5 === 0
          ? '#7dd3fc'
          : idx % 7 === 0
            ? '#c4b5fd'
            : idx % 11 === 0
              ? '#fde68a'
              : '#ffffff';
      const lightHue =
        idx % 4 === 0
          ? '#0284c7'
          : idx % 6 === 0
            ? '#6366f1'
            : idx % 9 === 0
              ? '#059669'
              : idx % 13 === 0
                ? '#d97706'
                : '#1e293b';

      return {
        x: (Math.random() - 0.5) * 2600,
        y: (Math.random() - 0.5) * 1800,
        z: Math.random() * 1650 + 60,
        size: idx % 24 === 0 ? Math.random() * 2.5 + 1.4 : Math.random() * 1.65 + 0.55,
        twinkle: Math.random() * Math.PI * 2,
        flare: idx % 28 === 0,
        hue: isDark ? darkHue : lightHue,
      };
    });

    // Layer 2: Ambient Drifting Particles + Constellation Filaments
    const particleCount = particlesEnabled
      ? Math.round((width < 768 ? 42 : 95) * scaleFactor)
      : 0;

    const particles = Array.from({ length: particleCount }, (_, idx) => {
      const colorsDark = ['56,189,248', '139,92,246', '52,211,153', '99,102,241'];
      const colorsLight = ['2,132,199', '99,102,241', '5,150,105', '14,165,233'];
      const palette = isDark ? colorsDark : colorsLight;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.42,
        vy: (Math.random() - 0.5) * 0.36 - 0.08,
        radius: Math.random() * 3.4 + 1.5,
        phase: Math.random() * Math.PI * 2,
        rgb: palette[idx % palette.length],
        hasGlow: idx % 3 === 0,
      };
    });

    const pointer = { x: 0, y: 0, tx: 0, ty: 0, rawX: width * 0.5, rawY: height * 0.5 };
    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    const onMove = (e: PointerEvent) => {
      pointer.tx = (e.clientX / Math.max(width, 1) - 0.5) * 90;
      pointer.ty = (e.clientY / Math.max(height, 1) - 0.5) * 65;
      pointer.rawX = e.clientX;
      pointer.rawY = e.clientY;
    };
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });

    let rafId = 0;
    const anyActive = particlesEnabled || interstellarEnabled;
    const staticOnly = reducedMotion || intensity === 'minimal' || !anyActive;

    const render = (now: number) => {
      if (document.hidden && !staticOnly) {
        rafId = requestAnimationFrame(render);
        return;
      }

      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;

      // Base Backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      if (isDark) {
        bgGrad.addColorStop(0, '#02040a');
        bgGrad.addColorStop(0.5, '#070c1c');
        bgGrad.addColorStop(1, '#03050d');
      } else {
        bgGrad.addColorStop(0, '#f8faff');
        bgGrad.addColorStop(0.5, '#edf3ff');
        bgGrad.addColorStop(1, '#f4f7ff');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Interstellar Nebulae + 3D Warping Stars
      if (interstellarEnabled) {
        const neb1 = ctx.createRadialGradient(
          width * 0.76 - pointer.x * 0.55,
          height * 0.24 - pointer.y * 0.55,
          10,
          width * 0.76,
          height * 0.24,
          width * 0.55
        );
        if (isDark) {
          neb1.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
          neb1.addColorStop(0.45, 'rgba(99, 102, 241, 0.16)');
        } else {
          neb1.addColorStop(0, 'rgba(125, 211, 252, 0.44)');
          neb1.addColorStop(0.5, 'rgba(165, 180, 252, 0.28)');
        }
        neb1.addColorStop(1, 'transparent');
        ctx.fillStyle = neb1;
        ctx.fillRect(0, 0, width, height);

        const neb2 = ctx.createRadialGradient(
          width * 0.22 + pointer.x * 0.45,
          height * 0.74 + pointer.y * 0.45,
          10,
          width * 0.22,
          height * 0.74,
          width * 0.52
        );
        if (isDark) {
          neb2.addColorStop(0, 'rgba(16, 185, 129, 0.15)');
          neb2.addColorStop(0.55, 'rgba(139, 92, 246, 0.12)');
        } else {
          neb2.addColorStop(0, 'rgba(167, 243, 208, 0.36)');
          neb2.addColorStop(0.55, 'rgba(221, 214, 254, 0.28)');
        }
        neb2.addColorStop(1, 'transparent');
        ctx.fillStyle = neb2;
        ctx.fillRect(0, 0, width, height);

        const cx = width / 2 - pointer.x;
        const cy = height / 2 - pointer.y;
        const fov = 560;
        const t = now * 0.0022;

        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          if (!staticOnly) {
            s.z -= 1.35;
            if (s.z <= 40) {
              s.z = 1650;
              s.x = (Math.random() - 0.5) * 2600;
              s.y = (Math.random() - 0.5) * 1800;
            }
          }
          const scale = fov / s.z;
          const px = cx + s.x * scale;
          const py = cy + s.y * scale;
          if (px < -14 || px > width + 14 || py < -14 || py > height + 14) continue;

          const baseAlpha = (1.12 - s.z / 1700) * (0.7 + 0.3 * Math.sin(t + s.twinkle));
          const alpha = Math.min(1, isDark ? baseAlpha : baseAlpha * 0.65);
          const r = Math.max(0.7, s.size * scale * 0.95);

          ctx.globalAlpha = alpha;
          ctx.fillStyle = s.hue;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();

          if (s.flare && scale > 0.45) {
            ctx.strokeStyle = s.hue;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(px - r * 3.2, py);
            ctx.lineTo(px + r * 3.2, py);
            ctx.moveTo(px, py - r * 3.2);
            ctx.lineTo(px, py + r * 3.2);
            ctx.stroke();
          }
        }
        ctx.globalAlpha = 1;
      }

      // Ambient Drifting Particles + Neural Filaments
      if (particlesEnabled && particles.length > 0) {
        const ptT = now * 0.0014;
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          if (!staticOnly) {
            p.x += p.vx;
            p.y += p.vy;
            if (p.x < -20) p.x = width + 20;
            if (p.x > width + 20) p.x = -20;
            if (p.y < -20) p.y = height + 20;
            if (p.y > height + 20) p.y = -20;
          }

          const pulse = 0.55 + 0.45 * Math.sin(ptT + p.phase);
          const alpha = isDark ? 0.36 + 0.42 * pulse : 0.28 + 0.34 * pulse;

          if (p.hasGlow) {
            const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius * 4.2);
            halo.addColorStop(0, `rgba(${p.rgb}, ${alpha * 0.72})`);
            halo.addColorStop(1, 'transparent');
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius * 4.2, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.fillStyle = `rgba(${p.rgb}, ${alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();

          // Subtle filament links near nearby particles or cursor
          if (intensity !== 'minimal') {
            for (let j = i + 1; j < particles.length; j++) {
              const q = particles[j];
              const dx = p.x - q.x;
              const dy = p.y - q.y;
              const distSq = dx * dx + dy * dy;
              if (distSq < 15000) {
                const lineAlpha = (1 - distSq / 15000) * (isDark ? 0.16 : 0.14);
                ctx.strokeStyle = `rgba(${p.rgb}, ${lineAlpha})`;
                ctx.lineWidth = 0.8;
                ctx.beginPath();
                ctx.moveTo(p.x, p.y);
                ctx.lineTo(q.x, q.y);
                ctx.stroke();
              }
            }
          }
        }
      }

      if (!staticOnly) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onMove);
    };
  }, [theme, intensity, particlesEnabled, interstellarEnabled, reducedMotion]);

  return <canvas ref={canvasRef} className="h-full w-full block" />;
}

export function FluidBackground() {
  const theme = useAppStore((s) => s.theme);
  const effectsIntensity = useAppStore((s) => s.effectsIntensity);
  const particlesEnabled = useAppStore((s) => s.particlesEnabled);
  const interstellarEnabled = useAppStore((s) => s.interstellarEnabled);
  const reducedMotion = useAppStore((s) => s.reducedMotion);

  return (
    <div
      className={`fixed inset-0 z-0 pointer-events-none overflow-hidden ${
        theme === 'dark' ? 'bg-[#03050c]' : 'bg-[#f5f7fc]'
      }`}
      aria-hidden="true"
    >
      <CosmicSpaceCanvas
        theme={theme}
        intensity={effectsIntensity}
        particlesEnabled={particlesEnabled}
        interstellarEnabled={interstellarEnabled}
        reducedMotion={reducedMotion}
      />
      <div className="noise-overlay" />
    </div>
  );
}
