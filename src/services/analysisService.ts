import { LEARN_CATALOG } from '../data/learnCatalog';
import { useAppStore } from '../store/useAppStore';
import type {
  AnalysisInput,
  AnalysisResult,
  HighlightedPhrase,
  LearnItem,
  MatchedFactCheck,
  ModalityScores,
  RiskLevel,
  SupportedLanguage,
  UILanguage,
} from '../types/satyacheck';

const configuredApiUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
export const API_BASE_URL = (
  configuredApiUrl ||
  (typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? 'http://127.0.0.1:8000'
    : '')
).replace(/\/$/, '');

export interface SampleForward {
  id: string;
  label: string;
  language: SupportedLanguage;
  tag: string;
  text: string;
}

export interface SampleLink {
  id: string;
  label: string;
  url: string;
  caption: string;
}

export interface EpochMetric {
  epoch: number;
  trainLoss: number;
  valAccuracy: number;
  valMacroF1: number;
}

export interface BenchmarkReport {
  overallAccuracyPct: number;
  text: {
    samples: number;
    accuracyPct: number;
    macroF1Pct: number;
    checkpointAccuracyPct?: number;
    ece: number;
    perLanguage: Record<string, { samples: number; accuracy: number; macroF1: number }>;
  };
  link: {
    samples: number;
    accuracyPct: number;
    macroF1Pct: number;
    checkpointAccuracyPct?: number;
  };
  image: { samples: number; accuracyPct: number; aiAnchorScorePct?: number | null };
  audio: { samples: number; accuracyPct: number };
  video: { samples: number; accuracyPct: number };
  neuralTraining?: {
    text?: {
      datasets?: Record<string, number>;
      trainSamples?: number;
      valSamples?: number;
      epochs?: number;
      accuracyPct?: number;
      macroF1Pct?: number;
      rocAuc?: number;
      ece?: number;
      curatedAccuracyPct?: number;
      epochHistory?: EpochMetric[];
    };
    link?: {
      dataset?: string;
      trainSamples?: number;
      valSamples?: number;
      epochs?: number;
      accuracyPct?: number;
      macroF1Pct?: number;
      rocAuc?: number;
      epochHistory?: EpochMetric[];
    };
    audio?: {
      dataset?: string;
      trainSamples?: number;
      valSamples?: number;
      epochs?: number;
      accuracyPct?: number;
      macroF1Pct?: number;
      rocAuc?: number;
      ece?: number;
      unseenEvalAccuracyPct?: number | null;
      epochHistory?: EpochMetric[];
    };
  };
}

export const SAMPLE_FORWARDS: SampleForward[] = [
  {
    id: 'hi-recharge',
    label: 'हिंदी • फ्री रिचार्ज दावा',
    language: 'Hindi',
    tag: 'Scam / Phishing',
    text: 'ब्रेकिंग न्यूज़! भारत सरकार सभी छात्रों और नागरिकों को 3 महीने का मुफ्त 5G रिचार्ज दे रही है। आज रात 12 बजे से पहले नीचे दिए गए लिंक पर क्लिक करके अपना नंबर रजिस्टर करें, वरना ऑफर खत्म हो जाएगा। अभी 10 लोगों को फॉरवर्ड करें!',
  },
  {
    id: 'mr-health',
    label: 'मराठी • आरोग्य फॉरवर्ड',
    language: 'Marathi',
    tag: 'Health Misinfo',
    text: 'महत्त्वाची सूचना: दररोज सकाळी रिकाम्या पोटी गरम पाण्यात लिंबू आणि बेकिंग सोडा घेतल्यास ३ दिवसांत सर्व आजार बरे होतात असा WHO ने नवीन अहवालात दावा केला आहे. ही माहिती सर्वांना शेअर करा.',
  },
  {
    id: 'hinglish-kyc',
    label: 'Hinglish • Bank KYC Alert',
    language: 'Hinglish',
    tag: 'Financial Fraud',
    text: 'URGENT RBI Notice: Aapka SBI account aaj raat 9 PM ko block ho jayega kyunki aapka Aadhaar PAN KYC pending hai. Turant is link par OTP aur debit card verify karein otherwise 5000 penalty lagegi. Forward to family.',
  },
  {
    id: 'en-verified',
    label: 'English • Official Bulletin',
    language: 'English',
    tag: 'Low Risk Context',
    text: 'The India Meteorological Department (IMD) has forecast light to moderate rainfall over parts of coastal Maharashtra and Konkan over the next 48 hours. Citizens are advised to follow official local municipal updates.',
  },
];

export const SAMPLE_LINKS: SampleLink[] = [
  {
    id: 'phish-sbi',
    label: 'Suspicious KYC Link',
    url: 'https://sbi-kyc-update-urgent.top/verify-otp',
    caption: 'Aapka SBI account aaj raat block hoga, turant KYC verify karein.',
  },
  {
    id: 'phish-5g',
    label: 'Free 5G Scam Link',
    url: 'http://free-5g-recharge-gov-in.xyz/claim?uid=99',
    caption: 'Government free 3-month 5G recharge for students!',
  },
  {
    id: 'safe-pib',
    label: 'Official PIB Fact Check',
    url: 'https://factcheck.pib.gov.in/',
    caption: 'Official PIB Fact Check portal verifying government advisories.',
  },
];

export const LEARN_ITEMS: LearnItem[] = LEARN_CATALOG.en;
export { getLearnItems } from '../data/learnCatalog';

function isLocalBackendUrl(url: string): boolean {
  return url.includes('127.0.0.1') || url.includes('localhost');
}

export async function checkBackendHealth(): Promise<boolean> {
  if (!API_BASE_URL) return false;
  try {
    const timeoutMs = isLocalBackendUrl(API_BASE_URL) ? 1500 : 12000;
    const res = await fetch(`${API_BASE_URL}/api/v1/health`, {
      signal: AbortSignal.timeout(timeoutMs),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchBenchmarkMetrics(): Promise<BenchmarkReport | null> {
  if (!API_BASE_URL) return null;
  try {
    const timeoutMs = isLocalBackendUrl(API_BASE_URL) ? 2000 : 12000;
    const res = await fetch(`${API_BASE_URL}/api/v1/metrics`, {
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as BenchmarkReport;
    return typeof data.overallAccuracyPct === 'number' ? data : null;
  } catch {
    return null;
  }
}

function detectLanguageFallback(text: string): SupportedLanguage {
  if (/[\u0900-\u097F]/.test(text)) {
    const marathiHints = /(आहे|नाही|माहिती|केला|सर्व|पाण्यात|आजारा|महत्त्वाची|तुम्ही|करून|शेअर|च्या|तून|किंवा|बँक)/i;
    return marathiHints.test(text) ? 'Marathi' : 'Hindi';
  }
  const hinglishHints = /\b(aapka|hai|nahi|kyunki|turant|karo|karein|raat|aaj|kya|bhai|lagegi|bhejo)\b/i;
  if (hinglishHints.test(text)) return 'Hinglish';
  return 'English';
}

function scoreToLevel(score: number): RiskLevel {
  if (score >= 70) return 'High';
  if (score >= 35) return 'Medium';
  return 'Low';
}

async function analyzeLocalFallback(
  input: AnalysisInput,
  onStageChange?: (stage: string) => void
): Promise<AnalysisResult> {
  const uiLang: UILanguage = input.uiLanguage ?? useAppStore.getState().uiLanguage ?? 'en';
  const fallbackStage: Record<UILanguage, string> = {
    en: 'Running offline fallback',
    hi: 'ऑफ़लाइन फ़ॉलबैक विश्लेषण चल रहा है',
    mr: 'ऑफलाइन फॉलबॅक विश्लेषण सुरू आहे',
  };
  onStageChange?.(fallbackStage[uiLang]);
  await new Promise((r) => setTimeout(r, 450));

  const effectiveText =
    (input.text || input.url || '').trim() ||
    (uiLang === 'hi'
      ? `ऑफ़लाइन पूर्वावलोकन विश्लेषण (${input.fileName || input.modality})`
      : uiLang === 'mr'
        ? `ऑफलाइन पूर्वावलोकन विश्लेषण (${input.fileName || input.modality})`
        : `Offline preview analysis (${input.fileName || input.modality})`);
  const language = input.languageHint ?? detectLanguageFallback(effectiveText);
  const lower = effectiveText.toLowerCase();

  const rules: { rx: RegExp; weight: number; reasons: Record<UILanguage, string> }[] = [
    {
      rx: /(मुफ्त|फ्री|मोफत|free\s+5g|recharge)/gi,
      weight: 28,
      reasons: {
        en: 'Giveaway or free-recharge lure.',
        hi: 'मुफ़्त रिचार्ज या इनाम का लालच।',
        mr: 'मोफत रिचार्ज किंवा बक्षिसाचे आमिष.',
      },
    },
    {
      rx: /(आज रात|12 बजे|urgent|turant|तात्काळ|before midnight)/gi,
      weight: 24,
      reasons: {
        en: 'Artificial deadline urgency.',
        hi: 'तुरंत कार्रवाई या समय-सीमा का दबाव।',
        mr: 'तातडीची खोटी मुदत व घाई.',
      },
    },
    {
      rx: /(फॉरवर्ड|forward to|शेअर करा|10 लोगों)/gi,
      weight: 20,
      reasons: {
        en: 'Chain-forward call to action.',
        hi: 'अधिक लोगों को फॉरवर्ड करने का दबाव।',
        mr: 'पुढे फॉरवर्ड करण्याची साखळी.',
      },
    },
    {
      rx: /(otp|kyc|penalty|bit\.ly|\.xyz|\.top|\.click)/gi,
      weight: 30,
      reasons: {
        en: 'Credential or suspicious link lure.',
        hi: 'OTP/KYC या संदिग्ध लिंक का खतरा।',
        mr: 'OTP/KYC किंवा संशयास्पद लिंकचा धोका.',
      },
    },
  ];

  let score = 16;
  const highlightedPhrases: HighlightedPhrase[] = [];
  for (const r of rules) {
    const m = effectiveText.match(r.rx);
    if (m) {
      score += r.weight;
      highlightedPhrases.push({ text: m[0], reason: r.reasons[uiLang] });
    }
  }
  if (/imd|pib fact check|factcheck\.pib\.gov\.in/.test(lower) && highlightedPhrases.length === 0) {
    score = 10;
  }

  const riskScore = Math.min(96, Math.max(8, score));
  const riskLevel = scoreToLevel(riskScore);
  const matchedFactCheck: MatchedFactCheck | null = /5g|रिचार्ज|मोफत/.test(lower)
    ? {
      source: 'PIB Fact Check',
      claim:
        uiLang === 'hi'
          ? 'सरकार 3 महीने का मुफ्त 5G मोबाइल रिचार्ज दे रही है'
          : uiLang === 'mr'
            ? 'सरकार ३ महिन्यांचे मोफत 5G मोबाइल रिचार्ज देत आहे'
            : 'Government offering free 3-month 5G mobile recharge',
      verdict:
        uiLang === 'hi'
          ? 'असत्य — ऐसी कोई सरकारी मुफ्त रिचार्ज योजना नहीं है।'
          : uiLang === 'mr'
            ? 'खोटे — अशी कोणतीही सरकारी मोफत रिचार्ज योजना नाही.'
            : 'False — No such free recharge scheme exists.',
      url: 'https://factcheck.pib.gov.in/',
    }
    : null;

  const modalityScores: ModalityScores = {
    text: riskScore,
    image: input.modality === 'image' ? riskScore : null,
    audio: input.modality === 'audio' ? riskScore : null,
    video: input.modality === 'video' ? riskScore : null,
  };

  const explanations: Record<UILanguage, string> = {
    en: 'Evaluated via local fallback heuristics (FastAPI ML server offline).',
    hi: 'स्थानीय फ़ॉलबैक नियमों द्वारा विश्लेषण किया गया (FastAPI ML सर्वर ऑफ़लाइन है)।',
    mr: 'स्थानिक फॉलबॅक नियमांद्वारे तपासणी केली गेली (FastAPI ML सर्व्हर ऑफलाइन आहे).',
  };

  return {
    id: `chk_${Date.now()}`,
    createdAt: new Date().toISOString(),
    suite: input.suite ?? (input.modality === 'audio' ? 'fake_audio' : 'verify_news'),
    modality: input.modality,
    inputPreview: effectiveText.slice(0, 120),
    originalText: effectiveText,
    riskScore,
    reliabilityScore: 100 - riskScore,
    riskLevel,
    confidence: 84,
    language,
    highlightedPhrases,
    matchedFactCheck,
    modalityScores,
    explanation: explanations[uiLang],
    fileName: input.fileName,
    engineSource: 'local-fallback',
  };
}

/**
 * Primary analysis client: calls real FastAPI ML backend (http://127.0.0.1:8000)
 * for text, link, image, audio, and video, with seamless fallback if server is stopped.
 */
export async function analyzeSubmission(
  input: AnalysisInput,
  onStageChange?: (stage: string) => void
): Promise<AnalysisResult> {
  const uiLang: UILanguage = input.uiLanguage ?? useAppStore.getState().uiLanguage ?? 'en';
  const stageMapByLang: Record<UILanguage, Record<AnalysisInput['modality'], string[]>> = {
    en: {
      text: ['Tokenizing Indic text', 'Matching live news', 'Calibrating risk'],
      link: ['Inspecting URL structure', 'Checking domain trust', 'Scoring risk'],
      image: ['Running 4-backbone vision & ELA', 'Scanning splices', 'Calibrating proof'],
      audio: ['Extracting LFCC & Wav2Vec2', 'Checking voice clone', 'Calibrating proof'],
      video: ['Sampling OpenCV face mesh', 'Running flicker & OCR check', 'Scoring risk'],
    },
    hi: {
      text: ['टेक्स्ट टोकनाइज हो रहा है', 'ताज़ा समाचारों से मिलान', 'जोखिम स्कोर गणना'],
      link: ['URL संरचना जांच', 'डोमेन सुरक्षा जांच', 'जोखिम गणना'],
      image: ['4-मॉडल विज़न व ELA स्कैन', 'छेड़छाड़ जांच', 'प्रमाण तैयार हो रहे हैं'],
      audio: ['LFCC व Wav2Vec2 विश्लेषण', 'वॉइस क्लोन जांच', 'प्रमाण गणना'],
      video: ['फेस मेश व कीफ्रेम स्कैन', 'फ्लिकर व OCR जांच', 'निष्कर्ष तैयार'],
    },
    mr: {
      text: ['मजकूर विश्लेषण सुरू', 'ताज्या बातम्यांशी पडताळणी', 'जोखीम मोजमाप'],
      link: ['URL रचना तपासणी', 'डोमेन सुरक्षा तपासणी', 'जोखीम मोजमाप'],
      image: ['4-मॉडेल व्हिजन व ELA स्कॅन', 'छेडछाड तपासणी', 'पुरावे तयार करत आहे'],
      audio: ['LFCC व Wav2Vec2 विश्लेषण', 'व्हॉइस क्लोन तपासणी', 'पुरावे मोजमाप'],
      video: ['फेस मेश व कीफ्रेम स्कॅन', 'फ्लिकर व OCR तपासणी', 'अहवाल तयार'],
    },
  };

  const stages = stageMapByLang[uiLang][input.modality];
  onStageChange?.(stages[0]);

  if (!API_BASE_URL) {
    return analyzeLocalFallback(input, onStageChange);
  }

  try {
    let response: Response;

    if (input.modality === 'text') {
      response = await fetch(`${API_BASE_URL}/api/v1/analyze/text`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: input.text || '',
          suite: input.suite || 'verify_news',
          uiLanguage: uiLang,
        }),
      });
    } else if (input.modality === 'link') {
      response = await fetch(`${API_BASE_URL}/api/v1/analyze/link`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: input.url || input.text || '',
          caption: input.text || '',
          suite: input.suite || 'verify_news',
          uiLanguage: uiLang,
        }),
      });
    } else {
      const form = new FormData();
      if (input.file) form.append('file', input.file);
      form.append('caption', input.text || '');
      form.append('suite', input.suite || 'verify_news');
      form.append('uiLanguage', uiLang);
      response = await fetch(`${API_BASE_URL}/api/v1/analyze/${input.modality}`, {
        method: 'POST',
        body: form,
      });
    }

    onStageChange?.(stages[1]);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = (await response.json()) as AnalysisResult;
    onStageChange?.(stages[2]);
    return {
      ...data,
      suite: data.suite ?? input.suite ?? 'verify_news',
      engineSource: 'fastapi-ml',
    };
  } catch {
    return analyzeLocalFallback(input, onStageChange);
  }
}
