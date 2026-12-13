import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCheck,
  Forward,
  Link2,
  Mic,
  MoreVertical,
  Phone,
  ScanFace,
  ShieldAlert,
  Video,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAppStore } from '../store/useAppStore';

interface PhoneChatScreenProps {
  stepOverride?: number | null;
}

/**
 * Messaging UI (no copyrighted brand logos) filled with realistic forwarded
 * messages, a real AI-generated human portrait with live 468-pt facial landmark
 * deepfake scanning, a Hindi/English viral scam forward + link, voice note bar,
 * and TruthLens AI Risk Verdict card.
 */
export function PhoneChatScreen({ stepOverride = null }: PhoneChatScreenProps) {
  const [autoPhase, setAutoPhase] = useState<0 | 1 | 2 | 3>(1);
  const theme = useAppStore((s) => s.theme);
  const isDark = theme === 'dark';

  useEffect(() => {
    if (stepOverride !== null) return;
    const runCycle = () => {
      setAutoPhase(0);
      const t1 = window.setTimeout(() => setAutoPhase(1), 1200);
      const t2 = window.setTimeout(() => setAutoPhase(2), 3400);
      const t3 = window.setTimeout(() => setAutoPhase(3), 5000);
      return [t1, t2, t3];
    };

    let timers = runCycle();
    const interval = window.setInterval(() => {
      timers.forEach(clearTimeout);
      timers = runCycle();
    }, 8500);

    return () => {
      timers.forEach(clearTimeout);
      clearInterval(interval);
    };
  }, [stepOverride]);

  const phase: 0 | 1 | 2 | 3 =
    stepOverride === 0 ? 0 : stepOverride === 1 ? 1 : stepOverride === 2 ? 3 : autoPhase;

  const scanningActive = phase === 1;
  const highlightActive = phase >= 2;
  const verdictVisible = phase >= 3;

  return (
    <div
      className={`relative h-full w-full flex flex-col select-none overflow-hidden font-sans ${
        isDark ? 'bg-[#0b141a] text-slate-100' : 'bg-[#efeae2] text-slate-900'
      }`}
    >
      {/* Subtle wallpaper pattern */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage: 'radial-gradient(currentColor 1px, transparent 1px)',
          backgroundSize: '14px 14px',
        }}
      />

      {/* Status bar + Dynamic Island */}
      <div
        className={`relative z-10 flex items-center justify-between px-4 pt-2.5 pb-1 text-[9.5px] ${
          isDark ? 'bg-[#1f2c34] text-slate-200' : 'bg-[#075e54] text-white'
        }`}
      >
        <span className="font-semibold tabular-nums">9:41</span>
        <div className="h-3.5 w-16 rounded-full bg-black/90" />
        <span className="font-semibold">5G</span>
      </div>

      {/* Messaging App Header */}
      <div
        className={`relative z-10 flex items-center justify-between px-3 py-1.5 shadow-sm ${
          isDark ? 'bg-[#1f2c34] text-white' : 'bg-[#075e54] text-white'
        }`}
      >
        <div className="flex items-center gap-2">
          <div className="h-6.5 w-6.5 rounded-full bg-emerald-400/25 border border-white/30 flex items-center justify-center text-[9.5px] font-bold">
            FG
          </div>
          <div>
            <p className="text-[10.5px] font-bold leading-tight">Family Group (12)</p>
            <p className="text-[8px] text-emerald-200">TruthLens Guard · Live</p>
          </div>
        </div>
        <div className="flex items-center gap-2 opacity-90">
          <Video className="h-3.5 w-3.5" />
          <Phone className="h-3 w-3" />
          <MoreVertical className="h-3.5 w-3.5" />
        </div>
      </div>

      {/* Chat Stream */}
      <div className="relative z-10 flex-1 p-2.5 space-y-2 overflow-hidden">
        <div className="text-center">
          <span
            className={`inline-block rounded-md px-2 py-0.5 text-[8px] font-medium shadow-xs ${
              isDark ? 'bg-[#182229] text-slate-400' : 'bg-white/90 text-slate-600'
            }`}
          >
            TODAY
          </span>
        </div>

        {/* Bubble 1: Forwarded Video with Real AI-Generated Human Portrait + Biometric Face Mesh */}
        <div
          className={`relative rounded-xl rounded-tl-xs p-2 shadow-sm border ${
            isDark
              ? 'bg-[#1f2c34] border-white/10 text-slate-100'
              : 'bg-white border-black/5 text-slate-900'
          }`}
        >
          <div className="flex items-center justify-between text-[8px] font-semibold text-amber-600 dark:text-amber-300 mb-1">
            <span className="inline-flex items-center gap-1 italic">
              <Forward className="h-2.5 w-2.5" />
              Forwarded many times
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-sky-600 dark:text-sky-300">
              <ScanFace className="h-2.5 w-2.5" />
              DEEPFAKE SCAN
            </span>
          </div>

          <div className="relative h-[108px] rounded-lg overflow-hidden bg-slate-950 mb-1.5">
            <img
              src="/images/deepfake-anchor.jpg"
              alt="AI news anchor portrait under biometric deepfake scan"
              className="h-full w-full object-cover object-[50%_20%]"
            />

            {/* Biometric Face Mesh Overlay aligned to portrait eyes/nose/mouth */}
            <svg
              viewBox="0 0 220 118"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <g
                stroke={highlightActive ? '#fb7185' : '#38bdf8'}
                strokeWidth="0.75"
                fill="none"
                opacity="0.92"
              >
                <polygon points="97,46 123,46 110,59" />
                <polygon points="86,49 97,46 93,65" />
                <polygon points="134,49 123,46 127,65" />
                <polygon points="93,65 110,59 101,71" />
                <polygon points="127,65 110,59 119,71" />
                <polygon points="101,71 119,71 110,84" />
                {[
                  [97, 46],
                  [123, 46],
                  [110, 59],
                  [101, 71],
                  [119, 71],
                  [110, 84],
                  [86, 49],
                  [134, 49],
                ].map(([cx, cy], idx) => (
                  <circle
                    key={idx}
                    cx={cx}
                    cy={cy}
                    r="1.9"
                    fill={highlightActive && idx >= 3 && idx <= 5 ? '#f43f5e' : '#38bdf8'}
                  />
                ))}
              </g>
              <g stroke={highlightActive ? '#f43f5e' : '#38bdf8'} strokeWidth="1.6" fill="none">
                <path d="M75 26 L75 18 L84 18" />
                <path d="M136 18 L145 18 L145 26" />
                <path d="M75 79 L75 87 L84 87" />
                <path d="M136 87 L145 87 L145 79" />
              </g>
            </svg>

            {scanningActive && (
              <motion.div
                initial={{ top: '4%' }}
                animate={{ top: ['4%', '88%', '4%'] }}
                transition={{ duration: 1.9, ease: 'easeInOut', repeat: Infinity }}
                className="pointer-events-none absolute left-0 right-0 h-5 bg-gradient-to-b from-transparent via-sky-400/45 to-transparent border-b border-sky-300"
              />
            )}

            <div className="absolute top-1.5 left-1.5 rounded bg-black/75 backdrop-blur-xs px-1.5 py-0.5 text-[7.5px] font-mono text-white flex items-center gap-1">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  highlightActive ? 'bg-rose-400' : 'bg-sky-400 animate-pulse'
                }`}
              />
              {highlightActive
                ? 'LIP-SYNC DRIFT 91% · SYNTHETIC'
                : 'SCANNING 468 FACE LANDMARKS'}
            </div>
          </div>

          <p className="text-[9.4px] leading-[1.4]">
            ब्रेकिंग न्यूज़! सभी छात्रों को{' '}
            <span
              className={`rounded px-0.5 font-semibold ${
                highlightActive ? 'bg-rose-500/20 text-rose-700 dark:text-rose-200 underline decoration-rose-500' : ''
              }`}
            >
              मुफ्त 5G रिचार्ज
            </span>{' '}
            मिल रहा है।{' '}
            <span
              className={`rounded px-0.5 font-semibold ${
                highlightActive ? 'bg-amber-500/20 text-amber-800 dark:text-amber-200 underline decoration-amber-500' : ''
              }`}
            >
              आज रात 12 बजे से पहले
            </span>{' '}
            लिंक खोलें और{' '}
            <span
              className={`rounded px-0.5 font-semibold ${
                highlightActive ? 'bg-rose-500/20 text-rose-700 dark:text-rose-200 underline decoration-rose-500' : ''
              }`}
            >
              10 लोगों को फॉरवर्ड करें!
            </span>
          </p>

          <div
            className={`mt-1 rounded-lg px-2 py-1 text-[8px] font-mono flex items-center gap-1.5 ${
              isDark ? 'bg-black/35 text-rose-300' : 'bg-rose-50 text-rose-700'
            }`}
          >
            <Link2 className="h-2.5 w-2.5 shrink-0" />
            <span className="truncate">http://free-5g-gov-claim.xyz/otp</span>
          </div>

          <div className="mt-0.5 flex items-center justify-end gap-1 text-[7.5px] opacity-65">
            <span>23:14</span>
            <CheckCheck className="h-2.5 w-2.5 text-sky-500" />
          </div>
        </div>

        {/* Bubble 2: Voice Note Bubble */}
        <div
          className={`rounded-xl rounded-tl-xs px-2.5 py-1.5 shadow-xs border flex items-center gap-2 ${
            isDark
              ? 'bg-[#1f2c34] border-white/10 text-slate-200'
              : 'bg-white border-black/5 text-slate-800'
          }`}
        >
          <div className="h-5.5 w-5.5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
            <Mic className="h-3 w-3" />
          </div>
          <div className="flex-1 flex items-end gap-0.5 h-3.5">
            {[40, 80, 55, 95, 65, 35, 75, 90, 50, 70, 85, 45, 60, 40].map((h, i) => (
              <span
                key={i}
                className={`flex-1 rounded-full ${highlightActive ? 'bg-rose-400' : 'bg-emerald-500/70'}`}
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
          <span className="text-[7.5px] font-mono opacity-75">0:14</span>
        </div>

        {/* TruthLens AI Risk Verdict Sheet */}
        <AnimatePresence>
          {verdictVisible && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.28 }}
              className={`rounded-xl p-2 border shadow-lg ${
                isDark
                  ? 'bg-[#111b21]/95 border-rose-500/40 text-white'
                  : 'bg-white/95 border-rose-200 text-slate-900'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1 font-display text-[10px] font-bold">
                  <ShieldAlert className="h-3.5 w-3.5 text-rose-500" />
                  HIGH RISK · <span className="text-rose-500 tabular-nums">89%</span>
                </span>
                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[7.5px] font-semibold text-emerald-600 dark:text-emerald-300">
                  PIB Fact Check
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                <div className="h-full w-[89%] rounded-full bg-gradient-to-r from-amber-500 to-rose-500" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
