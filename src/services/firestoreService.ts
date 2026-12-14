import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import type {
  AnalysisResult,
  EffectsIntensity,
  ThemeMode,
  UILanguage,
  UserSession,
} from '../types/satyacheck';
import { firestoreDb } from './firebaseConfig';

const LOCAL_HISTORY_PREFIX = 'truthlens_history_u_';
const LEGACY_LOCAL_HISTORY_PREFIX = 'satyacheck_history_u_';
const MAX_LOCAL_CHECKS = 40;
const MAX_CLOUD_DATA_URL_LEN = 80_000;

export type CloudSyncStatus = 'synced' | 'syncing' | 'offline' | 'error';

export interface UserPreferencesPayload {
  uiLanguage: UILanguage;
  theme: ThemeMode;
  effectsIntensity: EffectsIntensity;
  reducedMotion: boolean;
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        clean[k] = stripUndefinedDeep(v);
      }
    }
    return clean as T;
  }
  return value;
}

export function sanitizeCheckForCloud(uid: string, result: AnalysisResult): Record<string, unknown> {
  const safeScore = Math.max(0, Math.min(100, Math.round(result.riskScore)));
  const safeReliability = 100 - safeScore;

  const rawForensics = result.forensics;
  const forensicsCopy = rawForensics
    ? {
        elaPreviewUrl:
          rawForensics.elaPreviewUrl && rawForensics.elaPreviewUrl.length <= MAX_CLOUD_DATA_URL_LEN
            ? rawForensics.elaPreviewUrl
            : null,
        faceOverlayUrl:
          rawForensics.faceOverlayUrl && rawForensics.faceOverlayUrl.length <= MAX_CLOUD_DATA_URL_LEN
            ? rawForensics.faceOverlayUrl
            : null,
        facesDetected: rawForensics.facesDetected,
        elaHotspotRatio: rawForensics.elaHotspotRatio,
        laplacianVariance: rawForensics.laplacianVariance,
        deepfakeVitProb: rawForensics.deepfakeVitProb,
        audioWav2VecProb: rawForensics.audioWav2VecProb,
        spectralFlatness: rawForensics.spectralFlatness,
        zcrStd: rawForensics.zcrStd,
        temporalFlicker: rawForensics.temporalFlicker,
        sharpnessRatio: rawForensics.sharpnessRatio,
        ocrText: rawForensics.ocrText ? rawForensics.ocrText.slice(0, 15000) : undefined,
        audioTranscript: rawForensics.audioTranscript ? rawForensics.audioTranscript.slice(0, 15000) : undefined,
        audioDurationSec: rawForensics.audioDurationSec,
        audioTrackPresent: rawForensics.audioTrackPresent,
        videoFramesSampled: rawForensics.videoFramesSampled,
      }
    : undefined;

  const clampedLanguage =
    result.language === 'Hindi' ||
    result.language === 'Marathi' ||
    result.language === 'Hinglish' ||
    result.language === 'English'
      ? result.language
      : 'English';

  const basePayload: Record<string, unknown> = {
    id: result.id.slice(0, 64),
    userId: uid,
    createdAt: (result.createdAt || new Date().toISOString()).slice(0, 64),
    modality: result.modality,
    inputPreview: (result.inputPreview || '').slice(0, 480),
    originalText: (result.originalText || '').slice(0, 15000),
    riskScore: safeScore,
    reliabilityScore: safeReliability,
    riskLevel: result.riskLevel,
    confidence:
      typeof result.confidence === 'number' && !result.modelSummary?.neuralUnavailableInconclusive
        ? Math.max(0, Math.min(100, Math.round(result.confidence)))
        : 0,
    language: clampedLanguage,
    highlightedPhrases: (result.highlightedPhrases ?? []).slice(0, 50),
    matchedFactCheck: result.matchedFactCheck ?? null,
    modalityScores: result.modalityScores,
    explanation: (result.explanation || '').slice(0, 3800),
    fileName: result.fileName ? result.fileName.slice(0, 512) : null,
    forensics: forensicsCopy ?? null,
    evidenceFactors: (result.evidenceFactors ?? []).slice(0, 50),
    tokenAttributions: (result.tokenAttributions ?? []).slice(0, 100),
    liveLinkInfo: result.liveLinkInfo ?? null,
    liveVerification: result.liveVerification
      ? {
          ...result.liveVerification,
          claimExtracted: (result.liveVerification.claimExtracted || '').slice(0, 2000),
          rationale: (result.liveVerification.rationale || '').slice(0, 8000),
          evidencePoints: (result.liveVerification.evidencePoints ?? []).slice(0, 20),
          citedArticles: (result.liveVerification.citedArticles ?? []).slice(0, 20),
        }
      : null,
    modelSummary: result.modelSummary
      ? {
          ...result.modelSummary,
          secondaryModels: Array.from(
            new Set([
              ...(result.modelSummary.secondaryModels ?? []),
              ...(result.suite ? [`suite:${result.suite}`] : []),
            ])
          ).slice(0, 20),
        }
      : result.suite
        ? {
            primaryEngine: 'TruthLens AI ML Engine',
            secondaryModels: [`suite:${result.suite}`],
            fusionFormula: 'Suite verification pipeline',
            inferenceMs: 0,
          }
        : null,
    engineSource: result.engineSource ?? 'fastapi-ml',
    savedAt: serverTimestamp(),
  };

  return stripUndefinedDeep(basePayload);
}

export function loadLocalUserHistory(uid: string | null | undefined): AnalysisResult[] {
  const key = `${LOCAL_HISTORY_PREFIX}${uid || 'anonymous'}`;
  const legacyKey = `${LEGACY_LOCAL_HISTORY_PREFIX}${uid || 'anonymous'}`;
  try {
    const raw = window.localStorage.getItem(key) || window.localStorage.getItem(legacyKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalUserHistory(uid: string | null | undefined, items: AnalysisResult[]): void {
  const key = `${LOCAL_HISTORY_PREFIX}${uid || 'anonymous'}`;
  try {
    window.localStorage.setItem(key, JSON.stringify(items.slice(0, MAX_LOCAL_CHECKS)));
  } catch {
    // Ignore storage quota or restricted browsing mode errors
  }
}

export async function syncUserProfileToFirestore(
  user: UserSession,
  prefs?: UserPreferencesPayload
): Promise<boolean> {
  if (!user.id) return false;
  try {
    const payload: Record<string, unknown> = stripUndefinedDeep({
      uid: user.id,
      name: (user.name || 'User').slice(0, 120),
      email: (user.email || 'guest@truthlens.ai').slice(0, 200),
      avatarUrl: user.avatarUrl ?? null,
      provider: user.provider,
      isGuest: Boolean(user.isGuest),
      updatedAt: new Date().toISOString(),
      ...(prefs
        ? {
            uiLanguage: prefs.uiLanguage,
            theme: prefs.theme,
            effectsIntensity: prefs.effectsIntensity,
            reducedMotion: Boolean(prefs.reducedMotion),
          }
        : {}),
    });
    await setDoc(doc(firestoreDb, 'users', user.id), payload, { merge: true });
    return true;
  } catch {
    return false;
  }
}

export async function saveUserCheckToFirestore(
  uid: string,
  result: AnalysisResult
): Promise<boolean> {
  if (!uid || !result.id) return false;
  try {
    const payload = sanitizeCheckForCloud(uid, result);
    await setDoc(doc(firestoreDb, 'users', uid, 'checks', result.id), payload);
    return true;
  } catch {
    return false;
  }
}

export async function deleteUserCheckFromFirestore(
  uid: string,
  checkId: string
): Promise<boolean> {
  if (!uid || !checkId) return false;
  try {
    await deleteDoc(doc(firestoreDb, 'users', uid, 'checks', checkId));
    return true;
  } catch {
    return false;
  }
}

export async function clearUserChecksInFirestore(uid: string): Promise<boolean> {
  if (!uid) return false;
  try {
    const colRef = collection(firestoreDb, 'users', uid, 'checks');
    const snap = await getDocs(colRef);
    if (snap.empty) return true;
    const docs = snap.docs;
    for (let i = 0; i < docs.length; i += 400) {
      const batch = writeBatch(firestoreDb);
      for (const d of docs.slice(i, i + 400)) {
        batch.delete(d.ref);
      }
      await batch.commit();
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Subscribe to the authenticated user's persisted verification checks in real time.
 * Uses a standard collection query rather than Pipeline queries because real-time
 * `onSnapshot` sync and IndexedDB offline caching are required for user check history.
 */
export function subscribeUserChecks(
  uid: string,
  onChecks: (items: AnalysisResult[]) => void,
  onStatus?: (status: CloudSyncStatus) => void
): () => void {
  if (!uid) {
    onStatus?.('offline');
    return () => {};
  }

  onStatus?.('syncing');
  const q = query(
    collection(firestoreDb, 'users', uid, 'checks'),
    orderBy('createdAt', 'desc'),
    limit(MAX_LOCAL_CHECKS)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const cloudItems: AnalysisResult[] = snapshot.docs.map((d) => {
        const raw = d.data() as Partial<AnalysisResult> & { reliabilityScore?: number };
        const riskScore = typeof raw.riskScore === 'number' ? raw.riskScore : 50;
        const sec = raw.modelSummary?.secondaryModels ?? [];
        const inferredSuite =
          raw.suite ??
          (sec.includes('suite:deepfake')
            ? 'deepfake'
            : sec.includes('suite:fake_audio') || raw.modality === 'audio'
              ? 'fake_audio'
              : 'verify_news');
        return {
          ...(raw as AnalysisResult),
          id: raw.id || d.id,
          suite: inferredSuite,
          riskScore,
          reliabilityScore:
            typeof raw.reliabilityScore === 'number' ? raw.reliabilityScore : 100 - riskScore,
        };
      });
      onChecks(cloudItems);
      onStatus?.('synced');
    },
    () => {
      onStatus?.('offline');
    }
  );
}
