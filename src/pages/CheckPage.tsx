import {
  Activity,
  AlertCircle,
  ArrowUp,
  AudioWaveform,
  Cloud,
  FileText,
  Image as ImageIcon,
  Link2,
  Loader2,
  Mic,
  Newspaper,
  Paperclip,
  ScanFace,
  ShieldCheck,
  Square,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { type DragEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ResultView } from '../components/app/ResultView';
import { BrandLogo } from '../components/ui/BrandLogo';
import { TRANSLATIONS } from '../i18n/translations';
import { UI_COPY } from '../i18n/uiCopy';
import {
  analyzeSubmission,
  checkBackendHealth,
  fetchBenchmarkMetrics,
  SAMPLE_FORWARDS,
  SAMPLE_LINKS,
} from '../services/analysisService';
import { useAppStore } from '../store/useAppStore';
import type { DetectionSuite, ModalityType } from '../types/satyacheck';

const SUITE_META: Record<
  DetectionSuite,
  {
    route: string;
    allowed: ModalityType[];
    defaultModality: ModalityType;
    icon: typeof Newspaper;
    greeting: string;
    placeholder: Record<ModalityType, string>;
  }
> = {
  verify_news: {
    route: '/app/verify-news',
    allowed: ['text', 'link', 'image', 'video'],
    defaultModality: 'text',
    icon: Newspaper,
    greeting: 'What claim, link, or news clip should we verify?',
    placeholder: {
      text: 'Paste a news headline, viral forward, or social claim (English, Hindi, Marathi, Hinglish)…',
      link: 'Paste a caption or claim about this URL (optional)…',
      image: 'Optional claim/context for this newspaper photo or screenshot…',
      audio: 'Optional context for this voice note…',
      video: 'Optional claim/caption for this news video (reads ticker OCR + spoken audio)…',
    },
  },
  deepfake: {
    route: '/app/deepfake',
    allowed: ['image', 'video'],
    defaultModality: 'image',
    icon: ScanFace,
    greeting: 'Drop an image or video to prove if it’s Real or AI',
    placeholder: {
      text: 'Upload or drop a photo or video to run deepfake forensics…',
      link: 'Upload or drop an image or video…',
      image: 'Attach a photo or portrait above, and add optional notes here…',
      audio: 'Upload or drop an audio clip…',
      video: 'Attach an MP4/MOV video clip above, and add optional notes here…',
    },
  },
  fake_audio: {
    route: '/app/fake-audio',
    allowed: ['audio'],
    defaultModality: 'audio',
    icon: AudioWaveform,
    greeting: 'Record or drop audio to detect AI voice cloning',
    placeholder: {
      text: 'Record your voice or drop an audio file (.mp3, .wav, .flac, .webm)…',
      link: 'Drop an audio file…',
      image: 'Drop an audio file…',
      audio: 'Optional context or speaker note about this recording…',
      video: 'Drop an audio file…',
    },
  },
};

const TAB_LABELS: Record<ModalityType, { label: string; icon: typeof FileText }> = {
  text: { label: 'Text', icon: FileText },
  link: { label: 'Link', icon: Link2 },
  image: { label: 'Image', icon: ImageIcon },
  video: { label: 'Video', icon: Video },
  audio: { label: 'Audio', icon: Mic },
};

function ChatComposer({
  suite,
  compact = false,
}: {
  suite: DetectionSuite;
  compact?: boolean;
}) {
  const navigate = useNavigate();
  const allowed = SUITE_META[suite].allowed;
  const [modalityState, setModalityState] = useState<ModalityType>(SUITE_META[suite].defaultModality);
  const modality = allowed.includes(modalityState)
    ? modalityState
    : SUITE_META[suite].defaultModality;

  const [text, setText] = useState('');
  const [url, setUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const previewRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const addCheckResult = useAppStore((s) => s.addCheckResult);
  const user = useAppStore((s) => s.user);
  const guestChecksLeft = useAppStore((s) => s.guestChecksLeft);
  const decrementGuestCheck = useAppStore((s) => s.decrementGuestCheck);
  const uiLanguage = useAppStore((s) => s.uiLanguage);
  const t = TRANSLATIONS[uiLanguage].app;
  const cCopy = UI_COPY[uiLanguage].composer;

  useEffect(() => {
    return () => {
      if (previewRef.current?.startsWith('blob:')) URL.revokeObjectURL(previewRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
    };
  }, []);

  const updatePreview = (nextUrl: string | null) => {
    if (previewRef.current?.startsWith('blob:') && previewRef.current !== nextUrl) {
      URL.revokeObjectURL(previewRef.current);
    }
    previewRef.current = nextUrl;
    setPreviewUrl(nextUrl);
  };

  const selectMediaFile = (chosen: File | null, nextModality?: ModalityType) => {
    if (nextModality) setModalityState(nextModality);
    setFile(chosen);
    updatePreview(chosen ? URL.createObjectURL(chosen) : null);
    setError(null);
  };

  const handleSmartDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);

    const droppedFiles = e.dataTransfer?.files;
    if (droppedFiles && droppedFiles.length > 0) {
      const f = droppedFiles[0];
      const mime = (f.type || '').toLowerCase();
      const name = f.name.toLowerCase();

      if (mime.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/.test(name)) {
        if (suite === 'fake_audio') navigate('/app/deepfake');
        selectMediaFile(f, 'image');
        return;
      }
      if (mime.startsWith('audio/') || /\.(mp3|wav|flac|ogg|m4a|webm|aac)$/.test(name)) {
        if (suite !== 'fake_audio') navigate('/app/fake-audio');
        selectMediaFile(f, 'audio');
        return;
      }
      if (mime.startsWith('video/') || /\.(mp4|mov|mkv|avi|webm|m4v)$/.test(name)) {
        if (suite === 'fake_audio') navigate('/app/deepfake');
        selectMediaFile(f, 'video');
        return;
      }
      if (mime.startsWith('text/') || /\.(txt|md|csv|json|log)$/.test(name)) {
        f.text()
          .then((content) => {
            if (suite !== 'verify_news') navigate('/app/verify-news');
            setModalityState('text');
            setText(content.slice(0, 3000));
            setError(null);
          })
          .catch(() => setError(cCopy.unsupportedMime));
        return;
      }
      setError(`${cCopy.unsupportedMime} (${f.name})`);
      return;
    }

    const uriList = (e.dataTransfer?.getData('text/uri-list') || '').trim();
    const plain = (e.dataTransfer?.getData('text/plain') || '').trim();
    const candidate = uriList || plain;
    if (!candidate) return;

    if (/^https?:\/\/\S+$/i.test(candidate)) {
      if (suite !== 'verify_news') navigate('/app/verify-news');
      setModalityState('link');
      setUrl(candidate.slice(0, 2048));
      setError(null);
    } else {
      if (suite !== 'verify_news') navigate('/app/verify-news');
      setModalityState('text');
      setText(candidate.slice(0, 3000));
      setError(null);
    }
  };

  const handleFileInput = (chosen: File | undefined | null) => {
    if (!chosen) return;
    const mime = (chosen.type || '').toLowerCase();
    const name = chosen.name.toLowerCase();
    if (mime.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/.test(name)) {
      selectMediaFile(chosen, 'image');
    } else if (mime.startsWith('video/') || /\.(mp4|mov|mkv|avi|webm|m4v)$/.test(name)) {
      selectMediaFile(chosen, 'video');
    } else if (mime.startsWith('audio/') || /\.(mp3|wav|flac|ogg|m4a|webm|aac)$/.test(name)) {
      selectMediaFile(chosen, 'audio');
    } else {
      selectMediaFile(chosen, modality);
    }
  };

  const toggleRecording = async () => {
    if (recording) {
      if (timerRef.current) clearInterval(timerRef.current);
      mediaRecorderRef.current?.stop();
      setRecording(false);
      return;
    }
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError(cCopy.micDenied);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const recorded = new File([blob], `voice-note-${Date.now()}.webm`, { type: 'audio/webm' });
        selectMediaFile(recorded, 'audio');
        stream.getTracks().forEach((tr) => tr.stop());
      };
      recorder.start();
      setRecording(true);
      setRecSeconds(0);
      timerRef.current = window.setInterval(() => setRecSeconds((s) => s + 1), 1000);
    } catch {
      setError(cCopy.micDenied);
    }
  };

  const inferredModality: ModalityType =
    file && (modality === 'text' || modality === 'link')
      ? file.type.startsWith('video/')
        ? 'video'
        : file.type.startsWith('audio/')
          ? 'audio'
          : 'image'
      : modality === 'text' && /^https?:\/\/\S+$/i.test(text.trim()) && allowed.includes('link')
        ? 'link'
        : modality;

  const hasInput =
    inferredModality === 'text'
      ? text.trim().length > 0
      : inferredModality === 'link'
        ? (url.trim() || text.trim()).length > 0
        : Boolean(file || text.trim().length > 0);

  const handleAnalyze = async () => {
    setError(null);
    if (!hasInput) {
      setError(cCopy.inputNeeded);
      return;
    }
    if (user?.isGuest && guestChecksLeft <= 0) {
      setError(cCopy.guestLimitReached);
      return;
    }

    setLoading(true);
    try {
      const finalUrl = inferredModality === 'link' ? url.trim() || text.trim() : '';
      const result = await analyzeSubmission(
        {
          suite,
          modality: inferredModality,
          text: inferredModality === 'link' && !url.trim() ? '' : text,
          url: finalUrl,
          file,
          fileName: file?.name,
          previewUrl: previewUrl ?? undefined,
          uiLanguage,
        },
        setStage
      );
      addCheckResult(result);
      decrementGuestCheck();
      setText('');
      setUrl('');
      selectMediaFile(null);
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Verification failed. Please check the FastAPI server and try again.';
      setError(msg);
    } finally {
      setLoading(false);
      setStage('');
    }
  };

  const handleTextareaKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !loading && hasInput) {
      e.preventDefault();
      void handleAnalyze();
    }
  };

  const acceptMime =
    suite === 'fake_audio'
      ? 'audio/*'
      : suite === 'deepfake'
        ? 'image/*,video/*'
        : 'image/*,video/*,audio/*,.txt';

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragOver(false);
      }}
      onDrop={handleSmartDrop}
      className="relative w-full max-w-3xl mx-auto space-y-3"
    >
      {dragOver && (
        <div className="pointer-events-none absolute -inset-2 z-30 rounded-3xl border-2 border-dashed border-sky-500 bg-sky-50/95 dark:bg-[#1f2937]/95 flex flex-col items-center justify-center gap-1.5 p-4 text-center">
          <Upload className="h-7 w-7 text-sky-600 dark:text-sky-400 animate-bounce" />
          <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
            {cCopy.dragDropTitle}
          </p>
        </div>
      )}

      {/* Rounded ChatGPT Composer Pill */}
      <div className="gpt-composer rounded-[28px] p-3 sm:p-4 space-y-3 transition-shadow">
        {/* Attached Media Chip / Preview */}
        {file && (
          <div className="flex items-center gap-3 rounded-2xl bg-slate-100/90 dark:bg-[#232323] border border-[var(--gpt-border)] p-2.5">
            {previewUrl && inferredModality === 'image' && (
              <img
                src={previewUrl}
                alt="Attachment preview"
                className="h-12 w-12 rounded-xl object-cover border border-[var(--gpt-border)] shrink-0"
              />
            )}
            {previewUrl && inferredModality === 'video' && (
              <video
                src={previewUrl}
                className="h-12 w-16 rounded-xl object-cover bg-black border border-[var(--gpt-border)] shrink-0"
              />
            )}
            {inferredModality === 'audio' && (
              <div className="h-10 w-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                <AudioWaveform className="h-5 w-5" />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{file.name}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {(file.size / 1024).toFixed(1)} KB · {cCopy.readyFor} · {cCopy.tabLabels[inferredModality]}
              </p>
              {previewUrl && inferredModality === 'audio' && (
                <audio controls src={previewUrl} className="mt-1.5 w-full h-8" />
              )}
            </div>

            <button
              type="button"
              onClick={() => selectMediaFile(null)}
              aria-label="Remove attachment"
              className="h-7 w-7 rounded-full hover:bg-slate-200 dark:hover:bg-white/15 flex items-center justify-center text-slate-500 dark:text-slate-300 cursor-pointer shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Dedicated URL Input Row when Link Tab is active */}
        {modality === 'link' && (
          <div className="flex items-center gap-2 rounded-2xl bg-slate-50 dark:bg-[#252525] border border-[var(--gpt-border)] px-3.5 py-2">
            <Link2 className="h-4 w-4 text-slate-400 shrink-0" />
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder={t.placeholders.link}
              aria-label="URL to verify"
              className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
            />
          </div>
        )}

        {/* Main Prompt / Claim Textarea */}
        <textarea
          rows={compact ? 1 : 2}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleTextareaKeyDown}
          placeholder={cCopy.placeholders[suite][modality]}
          aria-label={cCopy.runVerify}
          className="w-full min-h-[44px] max-h-48 bg-transparent px-1 text-sm sm:text-[15px] text-slate-900 dark:text-[#ececec] placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none resize-y leading-relaxed"
        />

        {/* Composer Bottom Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <input
              ref={fileInputRef}
              type="file"
              accept={acceptMime}
              className="sr-only"
              onChange={(e) => {
                handleFileInput(e.target.files?.[0]);
                e.target.value = '';
              }}
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title={cCopy.attach}
              className="h-9 px-2.5 sm:px-3 rounded-full border border-[var(--gpt-border)] hover:bg-[var(--gpt-hover)] text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Paperclip className="h-3.5 w-3.5" />
              <span className="hidden xs:inline">{cCopy.attach}</span>
            </button>

            {(suite === 'fake_audio' || suite === 'verify_news') && (
              <button
                type="button"
                onClick={toggleRecording}
                title={recording ? cCopy.stopRec : cCopy.record}
                className={`h-9 px-2.5 sm:px-3 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 ${recording
                  ? 'bg-rose-600 text-white border-rose-600 animate-pulse'
                  : 'border-[var(--gpt-border)] hover:bg-[var(--gpt-hover)] text-slate-700 dark:text-slate-200'
                  }`}
              >
                {recording ? <Square className="h-3 w-3 fill-white" /> : <Mic className="h-3.5 w-3.5" />}
                <span>{recording ? `${cCopy.stopRec} (${recSeconds}s)` : cCopy.record}</span>
              </button>
            )}

            {/* Suite-Scoped Modality Selector Pills */}
            {allowed.length > 1 && (
              <div className="inline-flex flex-wrap rounded-full bg-slate-100 dark:bg-[#232323] border border-[var(--gpt-border)] p-0.5 max-w-full">
                {allowed.map((m) => {
                  const meta = TAB_LABELS[m];
                  const Icon = meta.icon;
                  const active = modality === m;
                  const label = cCopy.tabLabels[m];
                  return (
                    <button
                      key={m}
                      type="button"
                      title={label}
                      aria-label={label}
                      onClick={() => {
                        setModalityState(m);
                        setError(null);
                      }}
                      className={`h-7 px-2 sm:px-2.5 rounded-full text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${active
                        ? 'bg-white dark:bg-[#3a3a3a] text-slate-950 dark:text-white shadow-xs font-semibold'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                    >
                      <Icon className="h-3 w-3 shrink-0" />
                      <span className="hidden sm:inline">{label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0 ml-auto">
            {loading && stage && (
              <span className="text-[11px] font-medium text-sky-600 dark:text-sky-400 truncate max-w-[140px] sm:max-w-[180px]">
                {stage}
              </span>
            )}
            <button
              type="button"
              onClick={() => void handleAnalyze()}
              disabled={!hasInput || loading}
              aria-label={cCopy.runVerify}
              title={cCopy.runVerify}
              className="h-9 w-9 rounded-full bg-[#0d0d0d] dark:bg-white text-white dark:text-[#0d0d0d] flex items-center justify-center shadow-xs hover:opacity-85 transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/35 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-500" />
          <span>{error}</span>
        </div>
      )}

      {/* Starter Prompt Suggestions (Only when New Check screen is open cleanly) */}
      {!compact && suite === 'verify_news' && (
        <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
          {SAMPLE_FORWARDS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setModalityState('text');
                setText(s.text);
              }}
              className="rounded-full border border-[var(--gpt-border)] bg-white dark:bg-[#272727] hover:bg-slate-50 dark:hover:bg-[#323232] px-3 py-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-200 transition cursor-pointer"
            >
              {s.label}
            </button>
          ))}
          {SAMPLE_LINKS.slice(0, 2).map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => {
                setModalityState('link');
                setUrl(l.url);
                setText(l.caption);
              }}
              className="rounded-full border border-[var(--gpt-border)] bg-white dark:bg-[#272727] hover:bg-slate-50 dark:hover:bg-[#323232] px-3 py-1.5 text-[11px] font-medium text-sky-700 dark:text-sky-300 transition cursor-pointer"
            >
              {cCopy.linkPrefix} {l.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function CheckPage({ defaultSuite = 'verify_news' }: { defaultSuite?: DetectionSuite }) {
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [overallAcc, setOverallAcc] = useState<number>(99.36);

  const activeResult = useAppStore((s) => s.activeResult);
  const setActiveResult = useAppStore((s) => s.setActiveResult);
  const checkResetNonce = useAppStore((s) => s.checkResetNonce);
  const cloudSyncStatus = useAppStore((s) => s.cloudSyncStatus);
  const uiLanguage = useAppStore((s) => s.uiLanguage);
  const t = TRANSLATIONS[uiLanguage].app;
  const cCopy = UI_COPY[uiLanguage].composer;

  const suiteTitle =
    defaultSuite === 'deepfake'
      ? t.suites.deepfakeTitle
      : defaultSuite === 'fake_audio'
        ? t.suites.fakeAudioTitle
        : t.suites.verifyNewsTitle;

  useEffect(() => {
    checkBackendHealth().then(setBackendOnline);
    fetchBenchmarkMetrics().then((rep) => {
      if (rep?.overallAccuracyPct) setOverallAcc(rep.overallAccuracyPct);
    });
  }, []);

  if (!activeResult) {
    const SuiteIcon = SUITE_META[defaultSuite].icon;
    return (
      <div className="flex-1 flex flex-col items-center justify-center px-3 sm:px-6 py-8 sm:py-12 min-w-0">
        <div className="w-full max-w-3xl mx-auto space-y-6 text-center">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--gpt-border)] bg-slate-50 dark:bg-[#2a2a2a] px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-200">
              <SuiteIcon className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
              <span>{suiteTitle}</span>
              <span className="text-slate-300 dark:text-white/20">·</span>
              <span className={backendOnline ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}>
                {backendOnline ? `${overallAcc}% ${cCopy.evaluated}` : cCopy.offlineFallback}
              </span>
            </div>

            <h1 className="font-display text-xl sm:text-3xl font-semibold tracking-tight text-slate-950 dark:text-white px-1">
              {cCopy.greetings[defaultSuite]}
            </h1>
          </div>

          <ChatComposer key={`new-${defaultSuite}-${checkResetNonce}`} suite={defaultSuite} />

          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              {cCopy.footerProof}
            </span>
            <span className="inline-flex items-center gap-1">
              <Cloud className="h-3.5 w-3.5 text-sky-500" />
              {cloudSyncStatus === 'synced' ? cCopy.footerCloudSynced : cCopy.footerLocalHistory}
            </span>
            <span className="inline-flex items-center gap-1">
              <Activity className="h-3.5 w-3.5 text-indigo-500" />
              {cCopy.footerLangs}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 min-w-0">
      {/* Scrollable ChatGPT Verification Thread */}
      <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-6 space-y-6 min-w-0">
        {/* User Submission Bubble */}
        <div className="flex justify-end min-w-0">
          <div className="gpt-user-bubble rounded-3xl px-4 sm:px-5 py-3 max-w-[88%] sm:max-w-[78%] space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <span>{cCopy.tabLabels[activeResult.modality]} · {cCopy.submissionSuffix}</span>
              {activeResult.fileName && <span className="truncate max-w-[200px]">· {activeResult.fileName}</span>}
            </div>
            <p className="text-sm text-slate-900 dark:text-[#ececec] leading-relaxed whitespace-pre-wrap overflow-wrap-anywhere">
              {activeResult.originalText || activeResult.inputPreview}
            </p>
          </div>
        </div>

        {/* TruthLens AI Assistant Verification Response */}
        <div className="flex items-start gap-3 sm:gap-4 min-w-0">
          <div className="hidden sm:flex h-8 w-8 rounded-full border border-[var(--gpt-border)] bg-white dark:bg-[#2a2a2a] items-center justify-center shrink-0 mt-0.5 shadow-xs">
            <BrandLogo compact />
          </div>
          <div className="flex-1 min-w-0">
            <ResultView result={activeResult} onReset={() => setActiveResult(null)} />
          </div>
        </div>
      </div>

      {/* Persistent ChatGPT Bottom Composer */}
      <div className="sticky bottom-0 z-10 pt-3 pb-4 px-3 sm:px-6 bg-gradient-to-t from-[var(--gpt-main)] via-[var(--gpt-main)]/85 to-transparent">
        <ChatComposer key={`follow-${defaultSuite}-${activeResult.id}`} suite={defaultSuite} compact />
      </div>
    </div>
  );
}
