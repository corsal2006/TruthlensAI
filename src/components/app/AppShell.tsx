import {
  AudioWaveform,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  History,
  LogOut,
  Menu,
  Moon,
  Newspaper,
  PanelLeftClose,
  PanelLeftOpen,
  ScanFace,
  Settings,
  SquarePen,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { TRANSLATIONS } from '../../i18n/translations';
import { UI_COPY } from '../../i18n/uiCopy';
import { useAppStore } from '../../store/useAppStore';
import type { AnalysisResult, UILanguage, UserSession } from '../../types/satyacheck';
import { BrandLogo } from '../ui/BrandLogo';
import { UserSettingsModal } from './UserSettingsModal';

interface AppShellProps {
  children: ReactNode;
}

const LANG_OPTIONS: { code: UILanguage; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'hi', label: 'हिं' },
  { code: 'mr', label: 'मरा' },
];

function UserAvatar({ user, size = 'md' }: { user: UserSession | null; size?: 'sm' | 'md' }) {
  const dims = size === 'sm' ? 'h-7 w-7 text-[11px]' : 'h-8 w-8 text-xs';
  if (user?.avatarUrl) {
    return (
      <img
        src={user.avatarUrl}
        alt={user.name}
        referrerPolicy="no-referrer"
        className={`${dims} rounded-full object-cover border border-slate-200 dark:border-white/15 shrink-0`}
      />
    );
  }
  const initials = (user?.name || 'Guest')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

  return (
    <span
      className={`${dims} rounded-full bg-gradient-to-br from-emerald-500 to-sky-600 text-white font-bold flex items-center justify-center shrink-0`}
    >
      {initials || 'G'}
    </span>
  );
}

function getSuiteRouteForResult(item: AnalysisResult): string {
  if (item.suite === 'deepfake') return '/app/deepfake';
  if (item.suite === 'fake_audio' || item.modality === 'audio') return '/app/fake-audio';
  return '/app/verify-news';
}

export function AppShell({ children }: AppShellProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAppStore((s) => s.user);
  const history = useAppStore((s) => s.history);
  const activeResult = useAppStore((s) => s.activeResult);
  const setActiveResult = useAppStore((s) => s.setActiveResult);
  const deleteCheckResult = useAppStore((s) => s.deleteCheckResult);
  const uiLanguage = useAppStore((s) => s.uiLanguage);
  const setUILanguage = useAppStore((s) => s.setUILanguage);
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const guestChecksLeft = useAppStore((s) => s.guestChecksLeft);
  const triggerNewCheck = useAppStore((s) => s.triggerNewCheck);
  const openSettingsModal = useAppStore((s) => s.openSettingsModal);
  const openAuthModal = useAppStore((s) => s.openAuthModal);
  const logout = useAppStore((s) => s.logout);

  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [modelPickerOpen, setModelPickerOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const t = TRANSLATIONS[uiLanguage].app;
  const copy = UI_COPY[uiLanguage].sidebar;
  const setCopy = UI_COPY[uiLanguage].settings;
  const learnCopy = UI_COPY[uiLanguage].learn;

  const suiteItems = [
    {
      id: 'verify_news' as const,
      to: '/app/verify-news',
      isMatch: location.pathname === '/app' || location.pathname === '/app/verify-news',
      label: t.suites.verifyNewsShort,
      desc: copy.verifyNewsDesc,
      icon: Newspaper,
    },
    {
      id: 'deepfake' as const,
      to: '/app/deepfake',
      isMatch: location.pathname === '/app/deepfake',
      label: t.suites.deepfakeShort,
      desc: copy.deepfakeDesc,
      icon: ScanFace,
    },
    {
      id: 'fake_audio' as const,
      to: '/app/fake-audio',
      isMatch: location.pathname === '/app/fake-audio',
      label: t.suites.fakeAudioShort,
      desc: copy.fakeAudioDesc,
      icon: AudioWaveform,
    },
  ];

  const activeSuiteMeta =
    suiteItems.find((s) => s.isMatch) ??
    (location.pathname.includes('history')
      ? { label: t.history, desc: 'Saved verifications', icon: History, to: '/app/history' }
      : location.pathname.includes('learn')
        ? { label: t.learn, desc: 'Field guides', icon: BookOpen, to: '/app/learn' }
        : location.pathname.includes('settings')
          ? { label: t.settings, desc: 'Account & preferences', icon: Settings, to: '/app/settings' }
          : suiteItems[0]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModelPickerOpen(false);
        setProfileMenuOpen(false);
        setMobileDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleNewCheck = () => {
    triggerNewCheck();
    setMobileDrawerOpen(false);
    if (
      location.pathname === '/app/deepfake' ||
      location.pathname === '/app/fake-audio' ||
      location.pathname === '/app/verify-news' ||
      location.pathname === '/app'
    ) {
      return;
    }
    navigate('/app/verify-news');
  };

  const handleLogout = async () => {
    setProfileMenuOpen(false);
    setMobileDrawerOpen(false);
    await logout();
    navigate('/login');
  };

  const renderSidebarBody = (isMobileDrawer = false) => {
    const expanded = isMobileDrawer || sidebarExpanded;

    return (
      <div className="h-full flex flex-col justify-between select-none">
        {/* Top Controls + Navigation + Recent Checks */}
        <div className="flex flex-col min-h-0 flex-1">
          <div className="h-14 px-3 flex items-center justify-between gap-2 shrink-0 border-b border-[var(--gpt-border)]/70">
            {expanded ? (
              <div className="min-w-0 flex-1 overflow-hidden">
                <BrandLogo to="/" showTagline={false} />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setSidebarExpanded(true)}
                aria-label={copy.expandSidebar}
                title={copy.expandSidebar}
                className="h-9 w-9 mx-auto rounded-lg hover:bg-[var(--gpt-hover)] flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer shrink-0"
              >
                <PanelLeftOpen className="h-4.5 w-4.5" />
              </button>
            )}

            {expanded && (
              <div className="flex items-center gap-1 shrink-0">
                {!isMobileDrawer ? (
                  <button
                    type="button"
                    onClick={() => setSidebarExpanded(false)}
                    aria-label={copy.collapseSidebar}
                    title={copy.collapseSidebar}
                    className="h-8 w-8 rounded-lg hover:bg-[var(--gpt-hover)] flex items-center justify-center text-slate-500 dark:text-slate-400 cursor-pointer"
                  >
                    <PanelLeftClose className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setMobileDrawerOpen(false)}
                    aria-label="Close navigation menu"
                    className="h-8 w-8 rounded-lg hover:bg-[var(--gpt-hover)] flex items-center justify-center text-slate-500 dark:text-slate-400 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleNewCheck}
                  aria-label={t.newCheck}
                  title={t.newCheck}
                  className="h-8 w-8 rounded-lg hover:bg-[var(--gpt-hover)] flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <SquarePen className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          <div className="px-2.5 pb-2 shrink-0">
            <button
              type="button"
              onClick={handleNewCheck}
              title={t.newCheck}
              className={`w-full min-h-[38px] rounded-xl px-2.5 flex items-center gap-2.5 text-[13.5px] font-medium text-slate-800 dark:text-[#ececec] hover:bg-[var(--gpt-hover)] transition-colors cursor-pointer ${
                expanded ? 'justify-start' : 'justify-center'
              }`}
            >
              <SquarePen className="h-4 w-4 shrink-0" />
              {expanded && <span className="truncate">{t.newCheck}</span>}
            </button>
          </div>

          {/* Scrollable Sidebar Body */}
          <div className="flex-1 min-h-0 overflow-y-auto px-2.5 space-y-5 pb-3">
            {/* Verification Suites */}
            <div className="space-y-0.5">
              {expanded && (
                <p className="px-2.5 pt-1 pb-1 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                  {copy.suitesHeading}
                </p>
              )}
              {suiteItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.to}
                    type="button"
                    onClick={() => {
                      triggerNewCheck();
                      setMobileDrawerOpen(false);
                      navigate(item.to);
                    }}
                    title={item.label}
                    className={`w-full min-h-[38px] rounded-xl px-2.5 flex items-center gap-2.5 text-[13.5px] transition-colors cursor-pointer ${
                      expanded ? 'justify-start' : 'justify-center'
                    } ${
                      item.isMatch
                        ? 'bg-slate-200/80 dark:bg-white/10 font-semibold text-slate-950 dark:text-white'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-[var(--gpt-hover)]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {expanded && <span className="truncate">{item.label}</span>}
                  </button>
                );
              })}
            </div>

            {/* Library & Learn */}
            <div className="space-y-0.5 pt-2 border-t border-[var(--gpt-border)]">
              {[
                { to: '/app/history', label: t.history, icon: History },
                { to: '/app/learn', label: t.learn, icon: BookOpen },
              ].map((nav) => {
                const Icon = nav.icon;
                return (
                  <NavLink
                    key={nav.to}
                    to={nav.to}
                    onClick={() => setMobileDrawerOpen(false)}
                    title={nav.label}
                    className={({ isActive }) =>
                      `w-full min-h-[38px] rounded-xl px-2.5 flex items-center gap-2.5 text-[13.5px] transition-colors ${
                        expanded ? 'justify-start' : 'justify-center'
                      } ${
                        isActive
                          ? 'bg-slate-200/80 dark:bg-white/10 font-semibold text-slate-950 dark:text-white'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-[var(--gpt-hover)]'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {expanded && <span className="truncate">{nav.label}</span>}
                  </NavLink>
                );
              })}
            </div>

            {/* ChatGPT-style Recent Checks Thread List */}
            {expanded && history.length > 0 && (
              <div className="space-y-0.5 pt-2 border-t border-[var(--gpt-border)]">
                <p className="px-2.5 pt-1 pb-1 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                  {copy.recentChecks}
                </p>
                {history.slice(0, 14).map((item) => {
                  const isCurrent = activeResult?.id === item.id;
                  const dotColor =
                    item.riskLevel === 'Low'
                      ? 'bg-emerald-500'
                      : item.riskLevel === 'Medium'
                        ? 'bg-amber-500'
                        : 'bg-rose-500';
                  return (
                    <div
                      key={item.id}
                      className={`group flex items-center gap-1 rounded-xl px-2.5 min-h-[36px] transition-colors ${
                        isCurrent
                          ? 'bg-slate-200/80 dark:bg-white/10 text-slate-950 dark:text-white font-medium'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-[var(--gpt-hover)]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActiveResult(item);
                          setMobileDrawerOpen(false);
                          navigate(getSuiteRouteForResult(item));
                        }}
                        className="flex-1 min-w-0 flex items-center gap-2 py-1.5 text-left text-[13px] cursor-pointer"
                        title={item.inputPreview}
                      >
                        <span className={`h-2 w-2 rounded-full shrink-0 ${dotColor}`} />
                        <span className="truncate">{item.inputPreview || item.fileName || item.modality}</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteCheckResult(item.id);
                        }}
                        aria-label="Delete check"
                        className="opacity-0 group-hover:opacity-100 focus:opacity-100 h-6 w-6 rounded-md hover:bg-rose-500/15 text-slate-400 hover:text-rose-500 flex items-center justify-center shrink-0 transition-opacity cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Bottom User Profile & Settings Anchor */}
        <div className="relative p-2.5 border-t border-[var(--gpt-border)] shrink-0">
          {profileMenuOpen && (
            <div className="absolute bottom-full left-2.5 right-2.5 mb-2 min-w-[220px] rounded-2xl bg-white dark:bg-[#2a2a2a] border border-slate-200 dark:border-white/12 p-1.5 shadow-2xl z-40 space-y-0.5">
              <div className="px-3 py-2 border-b border-slate-100 dark:border-white/10 mb-1">
                <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                  {user?.name || 'Guest Explorer'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {user?.email || 'guest@truthlens.ai'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  setMobileDrawerOpen(false);
                  openSettingsModal();
                }}
                className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-[var(--gpt-hover)] flex items-center gap-2.5 cursor-pointer"
              >
                <Settings className="h-3.5 w-3.5" />
                {copy.userSettings}
              </button>
              <button
                type="button"
                onClick={() => {
                  toggleTheme();
                  setProfileMenuOpen(false);
                }}
                className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-[var(--gpt-hover)] flex items-center gap-2.5 cursor-pointer"
              >
                {theme === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
                {theme === 'light' ? setCopy.dark : setCopy.light}
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  setMobileDrawerOpen(false);
                  navigate('/app/settings');
                }}
                className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-[var(--gpt-hover)] flex items-center gap-2.5 cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5" />
                {learnCopy.benchmarkHeading}
              </button>
              <div className="my-1 border-t border-slate-100 dark:border-white/10" />
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/15 flex items-center gap-2.5 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                {user?.isGuest ? copy.signInToSync : copy.signOut}
              </button>
            </div>
          )}

          {expanded && user?.isGuest && (
            <div className="mb-2 rounded-xl bg-amber-50 dark:bg-amber-500/12 border border-amber-200/80 dark:border-amber-400/25 px-3 py-1.5 text-[11px] font-medium text-amber-800 dark:text-amber-200 flex items-center justify-between gap-2">
              <span className="truncate">{copy.guestLeft} · {guestChecksLeft}</span>
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="font-semibold underline shrink-0 cursor-pointer"
              >
                {copy.signIn}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setProfileMenuOpen((o) => !o)}
            aria-expanded={profileMenuOpen}
            className={`w-full rounded-xl p-2 hover:bg-[var(--gpt-hover)] flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
              expanded ? 'justify-start' : 'justify-center'
            }`}
          >
            <UserAvatar user={user} size="sm" />
            {expanded && (
              <>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-medium text-slate-900 dark:text-white truncate leading-tight">
                    {user?.name || 'Guest Explorer'}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate leading-tight">
                    {user?.isGuest ? copy.freeGuestTier : user?.email}
                  </p>
                </div>
                <ChevronUp
                  className={`h-4 w-4 text-slate-400 shrink-0 transition-transform ${
                    profileMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </>
            )}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-dvh-safe flex gpt-main text-slate-900 dark:text-[#ececec] overflow-x-clip">
      {/* Desktop ChatGPT Sidebar Rail */}
      <aside
        aria-label="App navigation"
        className={`hidden lg:flex flex-col shrink-0 border-r gpt-sidebar sticky top-0 h-screen transition-[width] duration-200 z-30 ${
          sidebarExpanded ? 'w-[260px]' : 'w-[64px]'
        }`}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {mobileDrawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[280px] max-w-[85vw] h-full gpt-sidebar border-r shadow-2xl">
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}

      {/* Main ChatGPT Canvas */}
      <div className="flex-1 flex flex-col min-w-0 min-h-dvh-safe">
        <header className="sticky top-0 z-20 h-14 px-2.5 sm:px-5 flex items-center justify-between gap-1.5 sm:gap-2 bg-[var(--gpt-sidebar)] backdrop-blur-md border-b border-[var(--gpt-border)]">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open menu"
              className="lg:hidden h-9 w-9 rounded-xl hover:bg-[var(--gpt-hover)] flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* ChatGPT-style Engine / Suite Switcher Dropdown */}
            <div className="relative min-w-0">
              <button
                type="button"
                onClick={() => setModelPickerOpen((o) => !o)}
                aria-expanded={modelPickerOpen}
                className="inline-flex items-center gap-1 rounded-xl px-2 sm:px-2.5 py-1.5 hover:bg-[var(--gpt-hover)] text-sm font-semibold text-slate-900 dark:text-white cursor-pointer max-w-full"
              >
                <span className="truncate">TruthLens AI</span>
                <span className="text-slate-400 dark:text-slate-500 font-normal truncate hidden sm:inline">
                  · {activeSuiteMeta.label}
                </span>
                <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
              </button>

              {modelPickerOpen && (
                <div className="absolute left-0 mt-2 w-[min(calc(100vw-1.5rem),20rem)] rounded-2xl bg-white dark:bg-[#2a2a2a] border border-slate-200 dark:border-white/12 p-1.5 shadow-2xl z-50 space-y-1">
                  <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {copy.selectEngine}
                  </p>
                  {suiteItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setModelPickerOpen(false);
                          triggerNewCheck();
                          navigate(item.to);
                        }}
                        className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-[var(--gpt-hover)] flex items-start gap-3 cursor-pointer"
                      >
                        <Icon className="h-4 w-4 mt-0.5 text-slate-600 dark:text-slate-300 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white">
                            {item.label}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                            {item.desc}
                          </p>
                        </div>
                        {item.isMatch && <Check className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Compact Language Pill */}
            <div
              className="inline-flex rounded-xl bg-slate-100 dark:bg-[#2a2a2a] border border-[var(--gpt-border)] p-0.5"
              role="group"
              aria-label="Interface language"
            >
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setUILanguage(opt.code)}
                  className={`px-1.5 sm:px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    uiLanguage === opt.code
                      ? 'bg-white dark:bg-[#3a3a3a] text-slate-950 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              className="h-8 w-8 rounded-xl border border-[var(--gpt-border)] hover:bg-[var(--gpt-hover)] flex items-center justify-center text-slate-600 dark:text-amber-300 cursor-pointer"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={openSettingsModal}
              aria-label="Open user settings"
              className="hidden sm:flex h-8 w-8 rounded-xl border border-[var(--gpt-border)] hover:bg-[var(--gpt-hover)] items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <Settings className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleNewCheck}
              aria-label={t.newCheck}
              title={t.newCheck}
              className="lg:hidden h-8 w-8 rounded-xl border border-[var(--gpt-border)] hover:bg-[var(--gpt-hover)] flex items-center justify-center text-slate-700 dark:text-white cursor-pointer"
            >
              <SquarePen className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 flex flex-col min-w-0 w-full">
          {children}
        </main>
      </div>

      <UserSettingsModal />
    </div>
  );
}
