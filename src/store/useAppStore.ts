import { create } from 'zustand';
import { authService, type AuthCredentials } from '../services/authService';
import {
  clearUserChecksInFirestore,
  type CloudSyncStatus,
  deleteUserCheckFromFirestore,
  loadLocalUserHistory,
  saveLocalUserHistory,
  saveUserCheckToFirestore,
  subscribeUserChecks,
  syncUserProfileToFirestore,
} from '../services/firestoreService';
import type {
  AnalysisResult,
  EffectsIntensity,
  ThemeMode,
  UILanguage,
  UserSession,
} from '../types/satyacheck';

const PREFS_KEY = 'truthlens_prefs_v3';
const LEGACY_PREFS_KEY = 'satyacheck_prefs_v2';

interface StoredPrefs {
  uiLanguage: UILanguage;
  theme: ThemeMode;
  effectsIntensity: EffectsIntensity;
  particlesEnabled: boolean;
  interstellarEnabled: boolean;
  reducedMotion: boolean;
  guestChecksLeft: number;
}

function applyThemeAttr(theme: ThemeMode): void {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }
}

function applySpaceFxAttr(particlesEnabled: boolean, interstellarEnabled: boolean): void {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.spaceFx =
      particlesEnabled || interstellarEnabled ? 'on' : 'off';
  }
}

function loadPrefs(): StoredPrefs {
  const systemReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const defaults: StoredPrefs = {
    uiLanguage: 'en',
    theme: 'light',
    effectsIntensity: systemReduced ? 'minimal' : 'high',
    particlesEnabled: !systemReduced,
    interstellarEnabled: !systemReduced,
    reducedMotion: Boolean(systemReduced),
    guestChecksLeft: 5,
  };
  try {
    const raw =
      window.localStorage.getItem(PREFS_KEY) ||
      window.localStorage.getItem(LEGACY_PREFS_KEY);
    if (!raw) {
      applyThemeAttr(defaults.theme);
      applySpaceFxAttr(defaults.particlesEnabled, defaults.interstellarEnabled);
      return defaults;
    }
    const merged = { ...defaults, ...(JSON.parse(raw) as Partial<StoredPrefs>) };
    applyThemeAttr(merged.theme);
    applySpaceFxAttr(merged.particlesEnabled, merged.interstellarEnabled);
    return merged;
  } catch {
    applyThemeAttr(defaults.theme);
    applySpaceFxAttr(defaults.particlesEnabled, defaults.interstellarEnabled);
    return defaults;
  }
}

function savePrefs(prefs: StoredPrefs): void {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage restriction
  }
}

interface AppState {
  user: UserSession | null;
  isAuthModalOpen: boolean;
  authModalTab: 'login' | 'signup';
  isSettingsModalOpen: boolean;
  uiLanguage: UILanguage;
  theme: ThemeMode;
  effectsIntensity: EffectsIntensity;
  particlesEnabled: boolean;
  interstellarEnabled: boolean;
  reducedMotion: boolean;
  guestChecksLeft: number;
  history: AnalysisResult[];
  activeResult: AnalysisResult | null;
  cloudSyncStatus: CloudSyncStatus;
  checkResetNonce: number;

  openAuthModal: (tab?: 'login' | 'signup') => void;
  closeAuthModal: () => void;
  openSettingsModal: () => void;
  closeSettingsModal: () => void;
  setUser: (user: UserSession | null) => void;
  setCloudSyncStatus: (status: CloudSyncStatus) => void;
  setHistoryFromCloud: (uid: string, cloudChecks: AnalysisResult[]) => void;
  loginWithEmail: (creds: AuthCredentials) => Promise<UserSession>;
  signUpWithEmail: (creds: AuthCredentials) => Promise<UserSession>;
  continueWithGoogle: () => Promise<UserSession>;
  continueAsGuest: () => Promise<UserSession>;
  updateProfileName: (name: string) => Promise<void>;
  logout: () => Promise<void>;

  setUILanguage: (lang: UILanguage) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setEffectsIntensity: (intensity: EffectsIntensity) => void;
  setParticlesEnabled: (enabled: boolean) => void;
  setInterstellarEnabled: (enabled: boolean) => void;
  setReducedMotion: (reduced: boolean) => void;
  addCheckResult: (result: AnalysisResult) => void;
  deleteCheckResult: (checkId: string) => void;
  setActiveResult: (result: AnalysisResult | null) => void;
  triggerNewCheck: () => void;
  clearHistory: () => void;
  decrementGuestCheck: () => void;
}

const initialPrefs = loadPrefs();
const initialUser = authService.getSession();

function currentPrefsPayload(s: AppState) {
  return {
    uiLanguage: s.uiLanguage,
    theme: s.theme,
    effectsIntensity: s.effectsIntensity,
    reducedMotion: s.reducedMotion,
  };
}

export const useAppStore = create<AppState>((set, get) => ({
  user: initialUser,
  isAuthModalOpen: false,
  authModalTab: 'login',
  isSettingsModalOpen: false,
  uiLanguage: initialPrefs.uiLanguage,
  theme: initialPrefs.theme,
  effectsIntensity: initialPrefs.effectsIntensity,
  particlesEnabled: initialPrefs.particlesEnabled,
  interstellarEnabled: initialPrefs.interstellarEnabled,
  reducedMotion: initialPrefs.reducedMotion,
  guestChecksLeft: initialPrefs.guestChecksLeft,
  history: initialUser ? loadLocalUserHistory(initialUser.id) : [],
  activeResult: null,
  cloudSyncStatus: initialUser ? 'syncing' : 'offline',
  checkResetNonce: 0,

  openAuthModal: (tab = 'login') => set({ isAuthModalOpen: true, authModalTab: tab }),
  closeAuthModal: () => set({ isAuthModalOpen: false }),
  openSettingsModal: () => set({ isSettingsModalOpen: true }),
  closeSettingsModal: () => set({ isSettingsModalOpen: false }),

  setUser: (user) => {
    const prevId = get().user?.id;
    if (!user) {
      set({ user: null, history: [], activeResult: null, cloudSyncStatus: 'offline' });
      return;
    }
    if (user.id !== prevId) {
      set({
        user,
        history: loadLocalUserHistory(user.id),
        activeResult: null,
        cloudSyncStatus: 'syncing',
      });
    } else {
      set({ user });
    }
  },

  setCloudSyncStatus: (cloudSyncStatus) => set({ cloudSyncStatus }),

  setHistoryFromCloud: (uid, cloudChecks) => {
    if (get().user?.id !== uid) return;
    // Merge any recent offline-only local entries not yet present in cloudChecks
    const localItems = loadLocalUserHistory(uid);
    const cloudIds = new Set(cloudChecks.map((c) => c.id));
    const localOnly = localItems.filter((c) => !cloudIds.has(c.id));
    const merged = [...cloudChecks, ...localOnly]
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
      .slice(0, 40);
    saveLocalUserHistory(uid, merged);
    set({ history: merged });
  },

  loginWithEmail: async (creds) => {
    const user = await authService.loginWithEmail(creds);
    get().setUser(user);
    set({ isAuthModalOpen: false });
    void syncUserProfileToFirestore(user, currentPrefsPayload(get()));
    return user;
  },

  signUpWithEmail: async (creds) => {
    const user = await authService.signUpWithEmail(creds);
    get().setUser(user);
    set({ isAuthModalOpen: false });
    void syncUserProfileToFirestore(user, currentPrefsPayload(get()));
    return user;
  },

  continueWithGoogle: async () => {
    const user = await authService.continueWithGoogle();
    get().setUser(user);
    set({ isAuthModalOpen: false });
    void syncUserProfileToFirestore(user, currentPrefsPayload(get()));
    return user;
  },

  continueAsGuest: async () => {
    const user = await authService.continueAsGuest();
    get().setUser(user);
    set({ isAuthModalOpen: false });
    void syncUserProfileToFirestore(user, currentPrefsPayload(get()));
    return user;
  },

  updateProfileName: async (name) => {
    const updated = await authService.updateDisplayName(name);
    if (updated) {
      set({ user: updated });
      void syncUserProfileToFirestore(updated, currentPrefsPayload(get()));
    }
  },

  logout: async () => {
    await authService.logout();
    set({ user: null, history: [], activeResult: null, cloudSyncStatus: 'offline' });
  },

  setUILanguage: (uiLanguage) => {
    const s = get();
    savePrefs({
      uiLanguage,
      theme: s.theme,
      effectsIntensity: s.effectsIntensity,
      particlesEnabled: s.particlesEnabled,
      interstellarEnabled: s.interstellarEnabled,
      reducedMotion: s.reducedMotion,
      guestChecksLeft: s.guestChecksLeft,
    });
    set({ uiLanguage });
    if (s.user) {
      void syncUserProfileToFirestore(s.user, { ...currentPrefsPayload(s), uiLanguage });
    }
  },

  setTheme: (theme) => {
    const s = get();
    applyThemeAttr(theme);
    savePrefs({
      uiLanguage: s.uiLanguage,
      theme,
      effectsIntensity: s.effectsIntensity,
      particlesEnabled: s.particlesEnabled,
      interstellarEnabled: s.interstellarEnabled,
      reducedMotion: s.reducedMotion,
      guestChecksLeft: s.guestChecksLeft,
    });
    set({ theme });
    if (s.user) {
      void syncUserProfileToFirestore(s.user, { ...currentPrefsPayload(s), theme });
    }
  },

  toggleTheme: () => {
    const next: ThemeMode = get().theme === 'light' ? 'dark' : 'light';
    get().setTheme(next);
  },

  setEffectsIntensity: (effectsIntensity) => {
    const s = get();
    savePrefs({
      uiLanguage: s.uiLanguage,
      theme: s.theme,
      effectsIntensity,
      particlesEnabled: s.particlesEnabled,
      interstellarEnabled: s.interstellarEnabled,
      reducedMotion: s.reducedMotion,
      guestChecksLeft: s.guestChecksLeft,
    });
    set({ effectsIntensity });
    if (s.user) {
      void syncUserProfileToFirestore(s.user, { ...currentPrefsPayload(s), effectsIntensity });
    }
  },

  setParticlesEnabled: (particlesEnabled) => {
    const s = get();
    applySpaceFxAttr(particlesEnabled, s.interstellarEnabled);
    savePrefs({
      uiLanguage: s.uiLanguage,
      theme: s.theme,
      effectsIntensity: s.effectsIntensity,
      particlesEnabled,
      interstellarEnabled: s.interstellarEnabled,
      reducedMotion: s.reducedMotion,
      guestChecksLeft: s.guestChecksLeft,
    });
    set({ particlesEnabled });
  },

  setInterstellarEnabled: (interstellarEnabled) => {
    const s = get();
    applySpaceFxAttr(s.particlesEnabled, interstellarEnabled);
    savePrefs({
      uiLanguage: s.uiLanguage,
      theme: s.theme,
      effectsIntensity: s.effectsIntensity,
      particlesEnabled: s.particlesEnabled,
      interstellarEnabled,
      reducedMotion: s.reducedMotion,
      guestChecksLeft: s.guestChecksLeft,
    });
    set({ interstellarEnabled });
  },

  setReducedMotion: (reducedMotion) => {
    const s = get();
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.reducedMotion = reducedMotion ? 'true' : 'false';
    }
    savePrefs({
      uiLanguage: s.uiLanguage,
      theme: s.theme,
      effectsIntensity: s.effectsIntensity,
      particlesEnabled: s.particlesEnabled,
      interstellarEnabled: s.interstellarEnabled,
      reducedMotion,
      guestChecksLeft: s.guestChecksLeft,
    });
    set({ reducedMotion });
    if (s.user) {
      void syncUserProfileToFirestore(s.user, { ...currentPrefsPayload(s), reducedMotion });
    }
  },

  addCheckResult: (rawResult) => {
    const result: AnalysisResult = {
      ...rawResult,
      reliabilityScore:
        typeof rawResult.reliabilityScore === 'number'
          ? rawResult.reliabilityScore
          : Math.max(0, Math.min(100, 100 - Math.round(rawResult.riskScore))),
    };
    const uid = get().user?.id;
    const next = [result, ...get().history.filter((h) => h.id !== result.id)].slice(0, 40);
    saveLocalUserHistory(uid, next);
    set({ history: next, activeResult: result });

    if (uid) {
      void saveUserCheckToFirestore(uid, result).then((ok) => {
        if (get().user?.id === uid) {
          set({ cloudSyncStatus: ok ? 'synced' : 'offline' });
        }
      });
    }
  },

  deleteCheckResult: (checkId) => {
    const uid = get().user?.id;
    const next = get().history.filter((h) => h.id !== checkId);
    saveLocalUserHistory(uid, next);
    const active = get().activeResult;
    set({
      history: next,
      activeResult: active?.id === checkId ? null : active,
    });
    if (uid) {
      void deleteUserCheckFromFirestore(uid, checkId);
    }
  },

  setActiveResult: (activeResult) => set({ activeResult }),

  triggerNewCheck: () =>
    set((state) => ({
      activeResult: null,
      checkResetNonce: state.checkResetNonce + 1,
    })),

  clearHistory: () => {
    const uid = get().user?.id;
    saveLocalUserHistory(uid, []);
    set({ history: [], activeResult: null });
    if (uid) {
      void clearUserChecksInFirestore(uid);
    }
  },

  decrementGuestCheck: () => {
    const s = get();
    if (!s.user?.isGuest) return;
    const guestChecksLeft = Math.max(0, s.guestChecksLeft - 1);
    savePrefs({
      uiLanguage: s.uiLanguage,
      theme: s.theme,
      effectsIntensity: s.effectsIntensity,
      particlesEnabled: s.particlesEnabled,
      interstellarEnabled: s.interstellarEnabled,
      reducedMotion: s.reducedMotion,
      guestChecksLeft,
    });
    set({ guestChecksLeft });
  },
}));

// Keep Firebase Auth state & per-user Cloud Firestore history synchronized
if (typeof window !== 'undefined') {
  let unsubChecks: (() => void) | null = null;
  let subscribedUid: string | null = null;

  authService.subscribeAuthState((user) => {
    const store = useAppStore.getState();
    store.setUser(user);

    if (user?.id !== subscribedUid) {
      if (unsubChecks) {
        unsubChecks();
        unsubChecks = null;
      }
      subscribedUid = user?.id ?? null;

      if (user?.id) {
        void syncUserProfileToFirestore(user, currentPrefsPayload(useAppStore.getState()));
        unsubChecks = subscribeUserChecks(
          user.id,
          (cloudChecks) => useAppStore.getState().setHistoryFromCloud(user.id, cloudChecks),
          (status) => useAppStore.getState().setCloudSyncStatus(status)
        );
      }
    }
  });
}
