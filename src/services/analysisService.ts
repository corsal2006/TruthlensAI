import { LEARN_CATALOG } from '../data/learnCatalog';
import { useAppStore } from '../store/useAppStore';
import type {
  AnalysisInput,
  AnalysisResult,
  LearnItem,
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

/**
 * Primary analysis client: calls real FastAPI ML backend (http://127.0.0.1:8000)
 * for text, link, image, audio, and video without fabricated offline scores.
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
    const noUrlMsg: Record<UILanguage, string> = {
      en: 'FastAPI ML backend URL is not configured. Connect the backend server to run real verification (dummy offline scoring is disabled).',
      hi: 'FastAPI ML सर्वर URL कॉन्फ़िगर नहीं है। वास्तविक सत्यापन के लिए बैकएंड सर्वर कनेक्ट करें।',
      mr: 'FastAPI ML सर्व्हर URL कॉन्फिगर केलेला नाही. अचूक तपासणीसाठी बॅकएंड सर्व्हर कनेक्ट करा.',
    };
    throw new Error(noUrlMsg[uiLang]);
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
    if (!response.ok) {
      let detail = `HTTP ${response.status}`;
      try {
        const errBody = (await response.json()) as { detail?: string };
        if (errBody?.detail) detail = String(errBody.detail);
      } catch {
        // Ignore non-JSON error bodies
      }
      throw new Error(detail);
    }
    const data = (await response.json()) as AnalysisResult;
    onStageChange?.(stages[2]);
    return {
      ...data,
      suite: data.suite ?? input.suite ?? 'verify_news',
      engineSource: 'fastapi-ml',
    };
  } catch (err) {
    const offlineMsg: Record<UILanguage, string> = {
      en: `FastAPI ML backend is offline or unreachable (${API_BASE_URL}). Please ensure the backend server is running and retry — dummy offline scores are disabled.`,
      hi: `FastAPI ML बैकएंड सर्वर ऑफ़लाइन या अनुपलब्ध है (${API_BASE_URL})। कृपया बैकएंड सर्वर चालू करें और पुनः प्रयास करें।`,
      mr: `FastAPI ML बॅकएंड सर्व्हर ऑफलाइन किंवा अनुपलब्ध आहे (${API_BASE_URL}). कृपया बॅकएंड सर्व्हर सुरू करून पुन्हा प्रयत्न करा.`,
    };
    if (err instanceof TypeError || (err instanceof Error && /fetch|network|abort|timeout|failed to fetch/i.test(err.message))) {
      throw new Error(offlineMsg[uiLang]);
    }
    throw err instanceof Error ? err : new Error(offlineMsg[uiLang]);
  }
}
