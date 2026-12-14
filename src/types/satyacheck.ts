export type ModalityType = 'text' | 'link' | 'image' | 'audio' | 'video';

export type DetectionSuite = 'verify_news' | 'deepfake' | 'fake_audio';

export interface HumanProofItem {
  title: string;
  status: 'verified' | 'warning' | 'danger' | 'info';
  summary: string;
}

export type RiskLevel = 'Low' | 'Medium' | 'High';

export type SupportedLanguage = 'Hindi' | 'Marathi' | 'English' | 'Hinglish';

export type UILanguage = 'en' | 'hi' | 'mr';

export type ThemeMode = 'light' | 'dark';

export type EffectsIntensity = 'high' | 'balanced' | 'minimal';

export interface HighlightedPhrase {
  text: string;
  reason: string;
}

export interface EvidenceFactor {
  id: string;
  name: string;
  category:
    | 'neural'
    | 'linguistic'
    | 'fact-check'
    | 'domain'
    | 'live-http'
    | 'visual'
    | 'audio'
    | 'temporal'
    | 'ocr';
  score: number; // 0 - 100
  weight: number; // 0 - 1 contribution share
  impact: 'increases_risk' | 'decreases_risk' | 'neutral';
  detail: string;
  rawValue?: string;
}

export interface TokenAttribution {
  token: string;
  weight: number; // Signed log-odds weight (+ increases risk, - lowers risk)
  direction: 'risk' | 'safe';
}

export interface LiveLinkInfo {
  host: string;
  resolvedUrl: string;
  finalUrl?: string;
  httpStatus?: number | null;
  tlsHttps: boolean;
  reachable: boolean;
  redirectCount: number;
  pageTitle?: string | null;
  hasPasswordOrOtpForm?: boolean;
  error?: string | null;
}

export interface ModelSummary {
  primaryEngine: string;
  secondaryModels: string[];
  fusionFormula: string;
  inferenceMs?: number;
  neuralModelAvailable?: boolean;
  neuralStatus?: string;
  neuralUnavailableInconclusive?: boolean;
  unavailableReason?: string | null;
}

export interface MatchedFactCheck {
  source: string;
  claim: string;
  verdict: string;
  url: string;
  publishedAt?: string;
  similarity?: number;
}

export interface ModalityScores {
  text: number | null;
  image: number | null;
  audio: number | null;
  video: number | null;
}

export interface CitedNewsArticle {
  title: string;
  source: string;
  publishedAt: string;
  url: string;
  isFactChecker: boolean;
}

export interface LiveEvidencePoint {
  point: string;
  supports: 'risk' | 'credibility' | 'context';
}

export interface LiveVerification {
  verdictLabel: string;
  aiRiskScore: number | null;
  confidence: number | null;
  claimExtracted: string;
  rationale: string;
  evidencePoints: LiveEvidencePoint[];
  citedArticles: CitedNewsArticle[];
  recommendedAction: string;
  queryUsed: string;
  fetchedAt?: string;
  model?: string | null;
}

export interface ForensicsArtifacts {
  elaPreviewUrl?: string | null;
  faceOverlayUrl?: string | null;
  facesDetected?: number;
  elaHotspotRatio?: number;
  laplacianVariance?: number;
  deepfakeVitProb?: number | null;
  audioWav2VecProb?: number | null;
  audioLfccProb?: number | null;
  neuralModelAvailable?: boolean;
  neuralStatus?: string;
  neuralUnavailableInconclusive?: boolean;
  unavailableReason?: string | null;
  spectralFlatness?: number;
  zcrStd?: number;
  temporalFlicker?: number;
  sharpnessRatio?: number;
  ocrText?: string;
  audioTranscript?: string;
  audioDurationSec?: number;
  audioTrackPresent?: boolean;
  videoFramesSampled?: number;
  hasCameraExif?: boolean;
  cameraLabel?: string | null;
  aiGeneratorTags?: string[];
  perModelScores?: Record<string, { fullProb: number; focusProb: number; peakProb: number }>;
  fftSpectralSlope?: number;
  rgbNoiseCorr?: number;
}

export interface AnalysisResult {
  id: string;
  createdAt: string;
  suite?: DetectionSuite;
  modality: ModalityType;
  inputPreview: string;
  originalText: string;
  riskScore: number; // 0 - 100 (misinformation / manipulation danger %)
  reliabilityScore?: number; // 0 - 100 (100 - riskScore)
  riskLevel: RiskLevel;
  confidence: number | null; // 0 - 100 or null when neural detector unavailable
  language: SupportedLanguage;
  highlightedPhrases: HighlightedPhrase[];
  matchedFactCheck: MatchedFactCheck | null;
  modalityScores: ModalityScores;
  explanation: string;
  humanProofs?: HumanProofItem[];
  fileName?: string;
  forensics?: ForensicsArtifacts;
  evidenceFactors?: EvidenceFactor[];
  tokenAttributions?: TokenAttribution[];
  liveLinkInfo?: LiveLinkInfo;
  liveVerification?: LiveVerification | null;
  modelSummary?: ModelSummary;
  engineSource?: 'fastapi-ml' | 'local-fallback';
}

export interface AnalysisInput {
  suite?: DetectionSuite;
  modality: ModalityType;
  text?: string;
  url?: string;
  file?: File | null;
  fileName?: string;
  previewUrl?: string;
  languageHint?: SupportedLanguage;
  uiLanguage?: UILanguage;
}

export interface UserSession {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  provider: 'email' | 'google' | 'guest';
  isGuest: boolean;
}

export interface LearnItem {
  id: string;
  kind: 'writeup' | 'ai-news' | 'ai-video';
  tag: string;
  title: string;
  summary: string;
  readTime: string;
  gradient: string;
  duration?: string;
  videoUrl?: string;
  vttTracks?: { start: string; end: string; text: string }[];
  actionSuite?: DetectionSuite;
  author: string;
  date: string;
  body: string[];
  keyTakeaways: string[];
  researchData?: {
    methodology: string;
    sampleSize: string;
    keyFinding: string;
    benchmarkTable: { metric: string; value: string }[];
  };
}
