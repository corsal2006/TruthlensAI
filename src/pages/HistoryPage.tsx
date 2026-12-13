import { Clock, Cloud, Plus, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GlassCard } from '../components/ui/GlassCard';
import { UI_COPY } from '../i18n/uiCopy';
import { useAppStore } from '../store/useAppStore';
import type { ModalityType, RiskLevel } from '../types/satyacheck';

export function HistoryPage() {
  const history = useAppStore((s) => s.history);
  const user = useAppStore((s) => s.user);
  const cloudSyncStatus = useAppStore((s) => s.cloudSyncStatus);
  const setActiveResult = useAppStore((s) => s.setActiveResult);
  const triggerNewCheck = useAppStore((s) => s.triggerNewCheck);
  const deleteCheckResult = useAppStore((s) => s.deleteCheckResult);
  const clearHistory = useAppStore((s) => s.clearHistory);
  const uiLanguage = useAppStore((s) => s.uiLanguage);
  const navigate = useNavigate();

  const hCopy = UI_COPY[uiLanguage].history;
  const cCopy = UI_COPY[uiLanguage].composer;

  const [query, setQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<'All' | RiskLevel>('All');
  const [modalityFilter, setModalityFilter] = useState<'all' | ModalityType>('all');

  const filtered = history.filter((item) => {
    const matchesRisk = riskFilter === 'All' || item.riskLevel === riskFilter;
    const matchesModality = modalityFilter === 'all' || item.modality === modalityFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      item.inputPreview.toLowerCase().includes(q) ||
      item.language.toLowerCase().includes(q) ||
      (item.matchedFactCheck?.source.toLowerCase().includes(q) ?? false);
    return matchesRisk && matchesModality && matchesQuery;
  });

  const badgeClass = (level: RiskLevel) =>
    level === 'Low'
      ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-400/30 text-emerald-700 dark:text-emerald-300'
      : level === 'Medium'
        ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-200 dark:border-amber-400/30 text-amber-800 dark:text-amber-300'
        : 'bg-rose-50 dark:bg-rose-500/15 border-rose-200 dark:border-rose-400/30 text-rose-700 dark:text-rose-300';

  const labelText = (level: RiskLevel) =>
    level === 'Low' ? hCopy.reliableBadge : level === 'Medium' ? hCopy.unverifiedBadge : hCopy.notReliableBadge;

  return (
    <div className="w-full max-w-4xl mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-6 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
            {hCopy.title}
          </h1>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
              <Cloud className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
              {cloudSyncStatus === 'synced'
                ? `${hCopy.syncedPrefix} ${user?.name || ''}`
                : `${hCopy.isolatedPrefix} (${user?.name || hCopy.guestName})`}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => {
              triggerNewCheck();
              navigate('/app');
            }}
            className="min-h-[38px] px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 shadow-sm hover:opacity-90 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            {hCopy.newCheck}
          </button>
          {history.length > 0 && (
            <button
              type="button"
              onClick={clearHistory}
              className="min-h-[38px] px-3.5 rounded-xl bg-white dark:bg-white/10 hover:bg-rose-50 dark:hover:bg-rose-500/15 border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-rose-700 inline-flex items-center gap-2 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {hCopy.clearHistory}
            </button>
          )}
        </div>
      </div>

      <GlassCard strong className="p-3.5 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 min-w-0">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={hCopy.searchPlaceholder}
            aria-label={hCopy.searchPlaceholder}
            className="w-full min-h-[40px] rounded-xl bg-white dark:bg-slate-950/75 border border-slate-200 dark:border-white/15 pl-10 pr-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['All', 'High', 'Medium', 'Low'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setRiskFilter(lvl)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold border cursor-pointer ${
                riskFilter === lvl
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 border-slate-900 dark:border-white'
                  : 'bg-white dark:bg-white/10 border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200'
              }`}
            >
              {lvl === 'All' ? hCopy.all : lvl === 'High' ? hCopy.high : lvl === 'Medium' ? hCopy.medium : hCopy.low}
            </button>
          ))}
          <select
            aria-label={hCopy.allModalities}
            value={modalityFilter}
            onChange={(e) => setModalityFilter(e.target.value as 'all' | ModalityType)}
            className="min-h-[36px] rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none"
          >
            <option value="all">{hCopy.allModalities}</option>
            <option value="text">{cCopy.tabLabels.text}</option>
            <option value="link">{cCopy.tabLabels.link}</option>
            <option value="image">{cCopy.tabLabels.image}</option>
            <option value="audio">{cCopy.tabLabels.audio}</option>
            <option value="video">{cCopy.tabLabels.video}</option>
          </select>
        </div>
      </GlassCard>

      {filtered.length === 0 ? (
        <GlassCard className="p-8 sm:p-10 text-center space-y-3">
          <Clock className="h-9 w-9 text-slate-400 mx-auto" />
          <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
            {history.length === 0 ? hCopy.emptyTitle : hCopy.emptyFilterTitle}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
            {history.length === 0 ? hCopy.emptyDesc : hCopy.emptyFilterDesc}
          </p>
          {history.length === 0 && (
            <button
              type="button"
              onClick={() => {
                triggerNewCheck();
                navigate('/app');
              }}
              className="mt-2 inline-flex min-h-[40px] px-5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-semibold text-xs items-center cursor-pointer"
            >
              + {hCopy.newCheck}
            </button>
          )}
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const reliability = item.reliabilityScore ?? Math.max(0, 100 - Math.round(item.riskScore));
            return (
              <GlassCard key={item.id} tilt className="p-4 sm:p-5 h-full flex flex-col justify-between gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${badgeClass(item.riskLevel)}`}
                    >
                      {labelText(item.riskLevel)} · {reliability}% {hCopy.trustLabel} ({item.riskScore}% {hCopy.riskLabel})
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {cCopy.tabLabels[item.modality]} · {item.language}
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteCheckResult(item.id)}
                      aria-label={`Delete check ${item.id}`}
                      className="h-7 w-7 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/15 text-slate-400 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setActiveResult(item);
                    const targetRoute =
                      item.suite === 'deepfake'
                        ? '/app/deepfake'
                        : item.suite === 'fake_audio' || item.modality === 'audio'
                          ? '/app/fake-audio'
                          : '/app/verify-news';
                    navigate(targetRoute);
                  }}
                  className="text-left flex-1 flex flex-col justify-between gap-3 cursor-pointer"
                >
                  <p className="text-sm text-slate-800 dark:text-slate-200 line-clamp-3 leading-relaxed overflow-wrap-anywhere">
                    {item.inputPreview}
                  </p>
                  <div className="pt-2.5 border-t border-slate-200/80 dark:border-white/10 w-full flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>{new Date(item.createdAt).toLocaleString()}</span>
                    <span className="text-sky-700 dark:text-sky-400 font-semibold">{hCopy.openReport} →</span>
                  </div>
                </button>
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
