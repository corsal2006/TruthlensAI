import { AnimatePresence, motion } from 'framer-motion';
import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AppShell } from './components/app/AppShell';
import { AuthCard } from './components/auth/AuthCard';
import { FluidBackground } from './scenes/FluidBackground';
import { useAppStore } from './store/useAppStore';

const LandingPage = lazy(() =>
  import('./pages/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const CheckPage = lazy(() =>
  import('./pages/CheckPage').then((m) => ({ default: m.CheckPage }))
);
const HistoryPage = lazy(() =>
  import('./pages/HistoryPage').then((m) => ({ default: m.HistoryPage }))
);
const LearnPage = lazy(() =>
  import('./pages/LearnPage').then((m) => ({ default: m.LearnPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

function RouteLoader() {
  return (
    <div className="min-h-[60dvh] flex items-center justify-center">
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#2a2a2a] px-6 py-4 text-sm font-medium text-slate-700 dark:text-slate-200 animate-pulse shadow-sm">
        Loading SatyaCheck…
      </div>
    </div>
  );
}

function ProtectedAppRoute({ children }: { children: ReactNode }) {
  const user = useAppStore((s) => s.user);
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <AppShell>{children}</AppShell>;
}

function AuthModal() {
  const isOpen = useAppStore((s) => s.isAuthModalOpen);
  const tab = useAppStore((s) => s.authModalTab);
  const closeAuthModal = useAppStore((s) => s.closeAuthModal);
  const location = useLocation();
  const navigate = useNavigate();

  const handleClose = () => {
    closeAuthModal();
    if (location.pathname === '/login') {
      navigate('/', { replace: true });
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/55 backdrop-blur-md px-3 py-6 sm:p-6 flex items-start sm:items-center justify-center"
          onClick={handleClose}
          role="dialog"
          aria-modal="true"
          aria-label="Sign in to TruthLens AI"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="relative my-auto w-full max-w-[412px]"
          >
            <AuthCard key={tab} initialTab={tab} onSuccess={closeAuthModal} onClose={handleClose} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function AppFrame() {
  const location = useLocation();
  const isWorkspace = location.pathname.startsWith('/app');

  return (
    <>
      <FluidBackground />
      <div className="relative z-10 min-h-dvh-safe">
        <AnimatePresence mode="wait">
          <motion.div
            key={isWorkspace ? '/app' : location.pathname}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            <Suspense fallback={<RouteLoader />}>
              <Routes location={location}>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LandingPage initialAuthPopup="login" />} />
                <Route
                  path="/app"
                  element={
                    <ProtectedAppRoute>
                      <CheckPage defaultSuite="verify_news" />
                    </ProtectedAppRoute>
                  }
                />
                <Route
                  path="/app/verify-news"
                  element={
                    <ProtectedAppRoute>
                      <CheckPage defaultSuite="verify_news" />
                    </ProtectedAppRoute>
                  }
                />
                <Route
                  path="/app/deepfake"
                  element={
                    <ProtectedAppRoute>
                      <CheckPage defaultSuite="deepfake" />
                    </ProtectedAppRoute>
                  }
                />
                <Route
                  path="/app/fake-audio"
                  element={
                    <ProtectedAppRoute>
                      <CheckPage defaultSuite="fake_audio" />
                    </ProtectedAppRoute>
                  }
                />
                <Route
                  path="/app/history"
                  element={
                    <ProtectedAppRoute>
                      <HistoryPage />
                    </ProtectedAppRoute>
                  }
                />
                <Route
                  path="/app/learn"
                  element={
                    <ProtectedAppRoute>
                      <LearnPage />
                    </ProtectedAppRoute>
                  }
                />
                <Route
                  path="/app/settings"
                  element={
                    <ProtectedAppRoute>
                      <SettingsPage />
                    </ProtectedAppRoute>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </motion.div>
        </AnimatePresence>
        <AuthModal />
      </div>
    </>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppFrame />
    </BrowserRouter>
  );
}

export default App;
