import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import type { UserSession } from '../types/satyacheck';
import { firebaseAuth } from './firebaseConfig';

export interface AuthCredentials {
  email: string;
  password: string;
  name?: string;
}

export interface AuthService {
  getSession(): UserSession | null;
  subscribeAuthState(cb: (user: UserSession | null) => void): () => void;
  loginWithEmail(creds: AuthCredentials): Promise<UserSession>;
  signUpWithEmail(creds: AuthCredentials): Promise<UserSession>;
  continueWithGoogle(): Promise<UserSession>;
  continueAsGuest(): Promise<UserSession>;
  updateDisplayName(name: string): Promise<UserSession | null>;
  requestPasswordReset(email: string): Promise<void>;
  logout(): Promise<void>;
}

const SESSION_KEY = 'truthlens_session_v3';
const LEGACY_SESSION_KEY = 'satyacheck_session_v2';
let memorySession: UserSession | null = null;

function readStoredSession(): UserSession | null {
  if (memorySession) return memorySession;
  try {
    const raw =
      window.localStorage.getItem(SESSION_KEY) ||
      window.localStorage.getItem(LEGACY_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserSession;
    memorySession = parsed;
    return parsed;
  } catch {
    return memorySession;
  }
}

function writeStoredSession(session: UserSession | null): void {
  memorySession = session;
  try {
    if (session) {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } else {
      window.localStorage.removeItem(SESSION_KEY);
      window.localStorage.removeItem(LEGACY_SESSION_KEY);
    }
  } catch {
    // Ignore storage quota / private mode restrictions
  }
}

function mapFirebaseUser(fbUser: User): UserSession {
  const isGoogle = fbUser.providerData.some((p) => p.providerId === 'google.com');
  const fallbackName = fbUser.email
    ? fbUser.email
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase())
    : 'Guest Explorer';

  return {
    id: fbUser.uid,
    name: fbUser.displayName || (fbUser.isAnonymous ? 'Guest Explorer' : fallbackName),
    email: fbUser.email || 'guest@truthlens.ai',
    avatarUrl: fbUser.photoURL || undefined,
    provider: fbUser.isAnonymous ? 'guest' : isGoogle ? 'google' : 'email',
    isGuest: fbUser.isAnonymous,
  };
}

function friendlyFirebaseError(err: unknown): Error {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return new Error('Invalid email or password. Please check your credentials or sign up.');
    case 'auth/email-already-in-use':
      return new Error('An account with this email already exists. Try logging in instead.');
    case 'auth/weak-password':
      return new Error('Password is too weak. Use at least 6 characters.');
    case 'auth/invalid-email':
      return new Error('Please enter a valid email address.');
    case 'auth/operation-not-allowed':
      return new Error(
        'This sign-in provider is not enabled yet in Firebase Console (Authentication → Sign-in method).'
      );
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return new Error('Google sign-in popup was closed before completing.');
    case 'auth/unauthorized-domain':
      return new Error(
        'Add localhost to Authorized Domains in Firebase Console → Authentication → Settings.'
      );
    case 'auth/too-many-requests':
      return new Error('Too many failed attempts. Please wait a moment and try again.');
    default:
      return err instanceof Error ? err : new Error('Authentication failed. Please try again.');
  }
}

class FirebaseAuthService implements AuthService {
  getSession(): UserSession | null {
    if (firebaseAuth.currentUser) {
      return mapFirebaseUser(firebaseAuth.currentUser);
    }
    return readStoredSession();
  }

  subscribeAuthState(cb: (user: UserSession | null) => void): () => void {
    return onAuthStateChanged(firebaseAuth, (fbUser) => {
      if (fbUser) {
        const mapped = mapFirebaseUser(fbUser);
        writeStoredSession(mapped);
        cb(mapped);
      } else {
        // Keep guest-only local session if user chose guest fallback while anonymous auth is disabled
        const stored = readStoredSession();
        if (stored?.isGuest) {
          cb(stored);
        } else {
          writeStoredSession(null);
          cb(null);
        }
      }
    });
  }

  async loginWithEmail({ email, password }: AuthCredentials): Promise<UserSession> {
    try {
      const cred = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
      const session = mapFirebaseUser(cred.user);
      writeStoredSession(session);
      return session;
    } catch (err) {
      throw friendlyFirebaseError(err);
    }
  }

  async signUpWithEmail({ email, password, name }: AuthCredentials): Promise<UserSession> {
    try {
      const cred = await createUserWithEmailAndPassword(firebaseAuth, email.trim(), password);
      if (name?.trim()) {
        await updateProfile(cred.user, { displayName: name.trim() });
      }
      const session = mapFirebaseUser(cred.user);
      writeStoredSession(session);
      return session;
    } catch (err) {
      throw friendlyFirebaseError(err);
    }
  }

  async continueWithGoogle(): Promise<UserSession> {
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(firebaseAuth, provider);
      const session = mapFirebaseUser(cred.user);
      writeStoredSession(session);
      return session;
    } catch (err) {
      throw friendlyFirebaseError(err);
    }
  }

  async continueAsGuest(): Promise<UserSession> {
    try {
      const cred = await signInAnonymously(firebaseAuth);
      const session = mapFirebaseUser(cred.user);
      writeStoredSession(session);
      return session;
    } catch {
      // Graceful fallback if Anonymous Auth isn't toggled on in Firebase Console
      const guestSession: UserSession = {
        id: `guest_${Date.now()}`,
        name: 'Guest Explorer',
        email: 'guest@truthlens.ai',
        provider: 'guest',
        isGuest: true,
      };
      writeStoredSession(guestSession);
      return guestSession;
    }
  }

  async updateDisplayName(name: string): Promise<UserSession | null> {
    const clean = name.trim();
    if (!clean) return this.getSession();
    if (firebaseAuth.currentUser) {
      await updateProfile(firebaseAuth.currentUser, { displayName: clean });
      const updated = mapFirebaseUser(firebaseAuth.currentUser);
      writeStoredSession(updated);
      return updated;
    }
    const current = readStoredSession();
    if (!current) return null;
    const updated = { ...current, name: clean };
    writeStoredSession(updated);
    return updated;
  }

  async requestPasswordReset(email: string): Promise<void> {
    if (!email.includes('@')) {
      throw new Error('Enter your email address above first so we can send a reset link.');
    }
    try {
      await sendPasswordResetEmail(firebaseAuth, email.trim());
    } catch (err) {
      throw friendlyFirebaseError(err);
    }
  }

  async logout(): Promise<void> {
    writeStoredSession(null);
    try {
      await signOut(firebaseAuth);
    } catch {
      // Ignore if already signed out
    }
  }
}

export const authService: AuthService = new FirebaseAuthService();
