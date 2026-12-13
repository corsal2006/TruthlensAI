import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getLearnItems } from '../../data/learnCatalog';
import { UI_COPY } from '../../i18n/uiCopy';
import { useAppStore } from '../../store/useAppStore';
import type { LearnItem } from '../../types/satyacheck';
import { GlassCard } from '../ui/GlassCard';

interface LearnCarouselProps {
  title?: string;
  subtitle?: string;
}

type ModalTab = 'overview' | 'research' | 'checklist';

export function LearnCarousel({ title, subtitle }: LearnCarouselProps) {
  const navigate = useNavigate();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const uiLanguage = useAppStore((s) => s.uiLanguage);
  const copy = UI_COPY[uiLanguage].learn;

  const localizedItems = useMemo(() => getLearnItems(uiLanguage), [uiLanguage]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modalTab, setModalTab] = useState<ModalTab>('overview');
  const [filter, setFilter] = useState<'all' | LearnItem['kind']>('all');

  // Keep open item live-synced when user switches EN / हिं / मरा inside modal
  const selected = useMemo(
    () => (selectedId ? localizedItems.find((i) => i.id === selectedId) ?? null : null),
    [localizedItems, selectedId]
  );

  // Dynamically generate localized WebVTT subtitle blob URL for native HTML5 <video>
  const vttBlobUrl = useMemo(() => {
    if (!selected?.vttTracks || selected.vttTracks.length === 0) return null;
    const lines = ['WEBVTT', ''];
    selected.vttTracks.forEach((cue, idx) => {
      lines.push(String(idx + 1));
      lines.push(`${cue.start} --> ${cue.end}`);
      lines.push(cue.text);
      lines.push('');
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/vtt' });
    return URL.createObjectURL(blob);
  }, [selected]);

  useEffect(() => {
    return () => {
      if (vttBlobUrl) URL.revokeObjectURL(vttBlobUrl);
    };
  }, [vttBlobUrl]);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  const openItem = (item: LearnItem, initialTab: ModalTab = 'overview') => {
    setSelectedId(item.id);
    setModalTab(initialTab);
  };

  const items =
    filter === 'all' ? localizedItems : localizedItems.filter((item) => item.kind === filter);

  const scrollByAmount = (dir: -1 | 1) => {
    scrollRef.current?.scrollBy({ left: dir * 340, behavior: 'smooth' });
  };

  const getCtaLabel = (item: LearnItem) => {
    if (item.kind === 'ai-video') return copy.watch;
    if (item.kind === 'ai-news') return copy.readReport;
    return copy.readGuide;
  };

  const suiteRouteMap = {
    verify_news: '/app/verify-news',
    deepfake: '/app/deepfake',
    fake_audio: '/app/fake-audio',
  } as const;

  return (
    <section className="py-10 sm:py-16 px-3 sm:px-6 max-w-6xl mx-auto min-w-0">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6 sm:mb-8">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400 mb-2">
            {copy.hubBadge}
          </p>
          <h2 className="font-display text-2xl sm:text-4xl font-bold text-slate-950 dark:text-white leading-tight">
            {title || copy.pageTitle}
          </h2>
          <p className="mt-1.5 text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl">
            {subtitle || copy.pageSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              ['all', copy.filterAll],
              ['writeup', copy.filterWriteup],
              ['ai-news', copy.filterReports],
              ['ai-video', copy.filterVideo],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`min-h-[34px] sm:min-h-[36px] px-3 sm:px-3.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                filter === key
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 border-slate-900 dark:border-white shadow-sm'
                  : 'bg-white/75 dark:bg-white/10 border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-white/15'
              }`}
            >
              {label}
            </button>
          ))}

          <div className="hidden sm:flex items-center gap-1.5 ml-2">
            <button
              type="button"
              onClick={() => scrollByAmount(-1)}
              aria-label="Scroll carousel left"
              className="h-9 w-9 rounded-full bg-white/85 dark:bg-white/10 border border-slate-200 dark:border-white/15 flex items-center justify-center text-slate-700 dark:text-white shadow-xs cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollByAmount(1)}
              aria-label="Scroll carousel right"
              className="h-9 w-9 rounded-full bg-white/85 dark:bg-white/10 border border-slate-200 dark:border-white/15 flex items-center justify-center text-slate-700 dark:text-white shadow-xs cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex gap-4 sm:gap-5 overflow-x-auto pb-4 snap-x snap-mandatory hide-scrollbar"
      >
        {items.map((item) => (
          <GlassCard
            key={item.id}
            tilt
            className="snap-start shrink-0 w-[min(86vw,305px)] sm:w-[325px] p-4 flex flex-col justify-between gap-4"
          >
            <div>
              <div
                onClick={() => openItem(item, 'overview')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openItem(item, 'overview');
                  }
                }}
                aria-label={item.title}
                className={`relative h-36 rounded-xl bg-gradient-to-br ${item.gradient} border border-white/60 dark:border-white/15 overflow-hidden flex items-center justify-center cursor-pointer group`}
              >
                <span className="absolute top-2.5 left-2.5 rounded-full bg-white/92 px-2.5 py-0.5 text-[10.5px] font-semibold text-slate-900 shadow-xs">
                  {item.tag}
                </span>
                <span className="absolute top-2.5 right-2.5 rounded-full bg-slate-900/80 px-2 py-0.5 text-[10px] font-mono text-white">
                  {item.readTime}
                </span>
                {item.kind === 'ai-video' ? (
                  <span className="h-12 w-12 rounded-full bg-white text-slate-950 flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                    <Play className="h-4 w-4 fill-slate-950 ml-0.5" />
                  </span>
                ) : item.kind === 'ai-news' ? (
                  <BarChart3 className="h-7 w-7 text-slate-800/80 group-hover:scale-105 transition-transform" aria-hidden="true" />
                ) : (
                  <BookOpen className="h-7 w-7 text-slate-800/75 group-hover:scale-105 transition-transform" aria-hidden="true" />
                )}
              </div>

              <h3 className="mt-4 font-display text-base font-bold text-slate-950 dark:text-white leading-snug line-clamp-2">
                {item.title}
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                {item.summary}
              </p>
            </div>

            <div className="pt-2.5 border-t border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                {item.author}
              </span>
              <button
                type="button"
                onClick={() => openItem(item, 'overview')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline py-1 cursor-pointer shrink-0"
              >
                {getCtaLabel(item)}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </GlassCard>
        ))}
      </div>

      {/* In-App Playable Video & Research Report Modal */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/60 backdrop-blur-md px-3 py-5 sm:p-6 flex items-start sm:items-center justify-center"
            onClick={() => setSelectedId(null)}
            role="dialog"
            aria-modal="true"
            aria-label={selected.title}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="glass-surface-strong my-auto w-full max-w-3xl rounded-3xl p-4 sm:p-7 max-h-[calc(100dvh-2.5rem)] overflow-y-auto space-y-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className="inline-block rounded-full bg-sky-50 dark:bg-sky-500/15 border border-sky-200 dark:border-sky-400/30 px-3 py-0.5 text-xs font-semibold text-sky-700 dark:text-sky-300">
                      {selected.tag} · {selected.readTime}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {selected.author} · {selected.date}
                    </span>
                  </div>
                  <h3 className="font-display text-lg sm:text-2xl font-bold text-slate-950 dark:text-white leading-snug">
                    {selected.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  aria-label="Close modal"
                  className="h-9 w-9 rounded-full bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 flex items-center justify-center text-slate-700 dark:text-white shrink-0 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* In-App Reader Tabs */}
              <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200/80 dark:border-white/10 pb-3">
                {(
                  [
                    ['overview', copy.tabOverview, FileText],
                    ...(selected.researchData ? [['research', copy.tabResearch, BarChart3] as const] : []),
                    ['checklist', copy.tabChecklist, CheckCircle2],
                  ] as const
                ).map(([tabKey, label, TabIcon]) => (
                  <button
                    key={tabKey}
                    type="button"
                    onClick={() => setModalTab(tabKey)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      modalTab === tabKey
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 shadow-xs'
                        : 'bg-slate-100/80 dark:bg-white/8 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/14'
                    }`}
                  >
                    <TabIcon className="h-3.5 w-3.5 shrink-0" />
                    {label}
                  </button>
                ))}
              </div>

              {modalTab === 'overview' && (
                <div className="space-y-4">
                  {/* Real Playable In-App HTML5 Video Player */}
                  {selected.kind === 'ai-video' && selected.videoUrl && (
                    <div className="space-y-2">
                      <div className="rounded-2xl overflow-hidden bg-slate-950 border border-slate-200/80 dark:border-white/15 shadow-lg">
                        <video
                          key={`${selected.id}-${uiLanguage}`}
                          src={selected.videoUrl}
                          controls
                          autoPlay
                          playsInline
                          preload="metadata"
                          className="w-full max-h-[340px] object-contain bg-black"
                        >
                          {vttBlobUrl && (
                            <track
                              kind="captions"
                              src={vttBlobUrl}
                              srcLang={uiLanguage}
                              label={uiLanguage.toUpperCase()}
                              default
                            />
                          )}
                        </video>
                      </div>
                      <p className="text-[11px] font-medium text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 shrink-0" />
                        {copy.videoCaptionsLabel}
                      </p>
                    </div>
                  )}

                  <div className="space-y-3 text-sm sm:text-[15px] text-slate-700 dark:text-slate-200 leading-relaxed">
                    {selected.body.map((para, idx) => (
                      <p key={idx}>{para}</p>
                    ))}
                  </div>
                </div>
              )}

              {modalTab === 'research' && selected.researchData && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 p-4 space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                        {copy.methodology}
                      </p>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                        {selected.researchData.methodology}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 p-4 space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                        {copy.sampleSize}
                      </p>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                        {selected.researchData.sampleSize}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-emerald-50/80 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-400/25 p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 mb-1">
                      {copy.keyFinding}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-100 leading-relaxed font-medium">
                      {selected.researchData.keyFinding}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {copy.benchmarkHeading}
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {selected.researchData.benchmarkTable.map((row) => (
                        <div
                          key={row.metric}
                          className="rounded-xl bg-white dark:bg-white/8 border border-slate-200/80 dark:border-white/12 p-3 text-center"
                        >
                          <p className="font-display text-lg font-bold text-slate-950 dark:text-white tabular-nums">
                            {row.value}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                            {row.metric}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {modalTab === 'checklist' && (
                <div className="rounded-2xl bg-emerald-50/80 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-400/25 p-4 sm:p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 mb-3">
                    {copy.keyTakeaways}
                  </p>
                  <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-200">
                    {selected.keyTakeaways.map((tip, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Footer Action Row Inside Modal */}
              <div className="pt-3 border-t border-slate-200/80 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                {selected.researchData && modalTab !== 'research' ? (
                  <button
                    type="button"
                    onClick={() => setModalTab('research')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-white cursor-pointer"
                  >
                    <BarChart3 className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                    {copy.tabResearch}
                  </button>
                ) : (
                  <span />
                )}

                {selected.actionSuite && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = suiteRouteMap[selected.actionSuite!];
                      setSelectedId(null);
                      navigate(target);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 px-4 py-2 text-xs font-semibold shadow-xs hover:opacity-90 cursor-pointer"
                  >
                    {copy.tryLiveBtn}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
