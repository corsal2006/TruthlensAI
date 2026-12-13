import { motion } from 'framer-motion';
import {
  Camera,
  ClipboardPaste,
  FileText,
  Image as ImageIcon,
  Link2,
  Mic,
  Square,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { TRANSLATIONS } from '../../i18n/translations';
import { SAMPLE_FORWARDS, SAMPLE_LINKS } from '../../services/analysisService';
import { useAppStore } from '../../store/useAppStore';
import type { DetectionSuite, ModalityType } from '../../types/satyacheck';

interface ModalityInputHubProps {
  suite?: DetectionSuite;
  allowedModalities?: ModalityType[];
  modality: ModalityType;
  onModalityChange: (m: ModalityType) => void;
  text: string;
  onTextChange: (val: string) => void;
  url: string;
  onUrlChange: (val: string) => void;
  file: File | null;
  previewUrl: string | null;
  onFileSelect: (file: File | null, previewUrl: string | null) => void;
}

export function ModalityInputHub({
  suite = 'verify_news',
  allowedModalities,
  modality,
  onModalityChange,
  text,
  onTextChange,
  url,
  onUrlChange,
  file,
  previewUrl,
  onFileSelect,
}: ModalityInputHubProps) {
  const uiLanguage = useAppStore((s) => s.uiLanguage);
  const t = TRANSLATIONS[uiLanguage].app;

  const [dragOver, setDragOver] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [recError, setRecError] = useState<string | null>(null);
  const [waveBars, setWaveBars] = useState<number[]>(Array(20).fill(18));

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const waveRef = useRef<number | null>(null);

  const allTabs: { id: ModalityType; label: string; icon: typeof FileText }[] = [
    { id: 'text', label: t.tabs.text, icon: FileText },
    { id: 'link', label: t.tabs.link, icon: Link2 },
    {
      id: 'image',
      label: suite === 'verify_news' ? 'Newspaper / Img' : suite === 'deepfake' ? 'Image Scan' : t.tabs.image,
      icon: ImageIcon,
    },
    { id: 'audio', label: t.tabs.audio, icon: Mic },
    {
      id: 'video',
      label: suite === 'verify_news' ? 'News Video' : suite === 'deepfake' ? 'Video Scan' : t.tabs.video,
      icon: Video,
    },
  ];
  const tabs = allowedModalities?.length
    ? allTabs.filter((tab) => allowedModalities.includes(tab.id))
    : allTabs;

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (waveRef.current) clearInterval(waveRef.current);
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
    };
  }, []);

  const handlePaste = async (target: 'text' | 'url') => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) {
        if (target === 'url') onUrlChange(clip);
        else onTextChange(clip);
      }
    } catch {
      // Clipboard unavailable
    }
  };

  const acceptFile = (chosen: File | undefined | null) => {
    if (!chosen) return;
    const objUrl = URL.createObjectURL(chosen);
    onFileSelect(chosen, objUrl);
  };

  const startRecording = async () => {
    setRecError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setRecError('Microphone recording is unavailable in this browser. Upload an audio file instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const recordedFile = new File([blob], `voice-note-${Date.now()}.webm`, {
          type: 'audio/webm',
        });
        acceptFile(recordedFile);
        stream.getTracks().forEach((tr) => tr.stop());
      };

      recorder.start();
      setRecording(true);
      setRecSeconds(0);
      timerRef.current = window.setInterval(() => setRecSeconds((s) => s + 1), 1000);
      waveRef.current = window.setInterval(() => {
        setWaveBars(Array.from({ length: 20 }, () => Math.floor(18 + Math.random() * 76)));
      }, 120);
    } catch {
      setRecError('Microphone access denied. Upload a voice note file below.');
    }
  };

  const stopRecording = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (waveRef.current) clearInterval(waveRef.current);
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  return (
    <div className="space-y-5">
      {tabs.length > 1 && (
        <div
          role="tablist"
          aria-label="Input modality"
          className={`grid gap-1 rounded-2xl bg-slate-100 dark:bg-white/10 p-1 border border-slate-200/80 dark:border-white/10 ${
            tabs.length === 2
              ? 'grid-cols-2'
              : tabs.length === 4
                ? 'grid-cols-4'
                : 'grid-cols-5'
          }`}
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = modality === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onModalityChange(tab.id)}
                className={`relative min-h-[42px] px-2 rounded-xl flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer z-10 ${
                  active
                    ? 'text-slate-950 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={`modality-tab-pill-${suite}`}
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-white dark:bg-slate-900 -z-10 shadow-sm border border-slate-200/70 dark:border-white/15"
                  />
                )}
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {modality === 'text' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Sample forwards:
            </span>
            <button
              type="button"
              onClick={() => handlePaste('text')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-950 py-1.5 px-3 rounded-lg bg-white dark:bg-white/10 border border-slate-200 dark:border-white/15 shadow-xs cursor-pointer"
            >
              <ClipboardPaste className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
              Paste
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_FORWARDS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onTextChange(s.text)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold border transition-colors cursor-pointer ${
                  text === s.text
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 border-slate-900 dark:border-white'
                    : 'bg-white dark:bg-white/10 hover:bg-slate-50 dark:hover:bg-white/15 border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <textarea
            rows={5}
            value={text}
            onChange={(e) => onTextChange(e.target.value)}
            placeholder={t.placeholders.text}
            aria-label="Forwarded message text"
            className="w-full rounded-2xl bg-white/95 dark:bg-slate-950/75 border border-slate-200 dark:border-white/15 p-4 text-sm sm:text-[15px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-sky-500 focus:outline-none resize-y shadow-inner"
          />
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Hindi · Marathi · Hinglish · English</span>
            <span className="tabular-nums">{text.length} / 3000</span>
          </div>
        </div>
      )}

      {modality === 'link' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Sample links to test:
            </span>
            <button
              type="button"
              onClick={() => handlePaste('url')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 py-1.5 px-3 rounded-lg bg-white dark:bg-white/10 border border-slate-200 dark:border-white/15 cursor-pointer"
            >
              <ClipboardPaste className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
              Paste URL
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_LINKS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  onUrlChange(s.url);
                  onTextChange(s.caption);
                }}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold border transition-colors cursor-pointer ${
                  url === s.url
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 border-slate-900 dark:border-white'
                    : 'bg-white dark:bg-white/10 border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <input
            type="url"
            value={url}
            onChange={(e) => onUrlChange(e.target.value)}
            placeholder={t.placeholders.link}
            aria-label="Suspicious URL"
            className="w-full min-h-[46px] rounded-xl bg-white/95 dark:bg-slate-950/75 border border-slate-200 dark:border-white/15 px-4 text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
          />

          <input
            type="text"
            value={text}
            onChange={(e) => onTextChange(e.target.value)}
            placeholder={t.placeholders.linkCaption}
            aria-label="Optional link message"
            className="w-full min-h-[44px] rounded-xl bg-white/90 dark:bg-slate-950/60 border border-slate-200 dark:border-white/15 px-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
          />
        </div>
      )}

      {modality === 'image' && (
        <div className="space-y-3">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              acceptFile(e.dataTransfer.files?.[0]);
            }}
            className={`rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
              dragOver
                ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-500/15'
                : 'border-slate-300 dark:border-white/20 bg-white/60 dark:bg-slate-950/50 hover:border-slate-400'
            }`}
          >
            {previewUrl ? (
              <div className="space-y-3">
                <div className="relative inline-block">
                  <img
                    src={previewUrl}
                    alt="Uploaded screenshot preview"
                    className="max-h-56 rounded-xl border border-slate-200 dark:border-white/15 mx-auto object-contain shadow-sm"
                  />
                  <button
                    type="button"
                    onClick={() => onFileSelect(null, null)}
                    aria-label="Remove selected image"
                    className="absolute -top-2 -right-2 h-8 w-8 rounded-full bg-slate-900 border border-white flex items-center justify-center text-white hover:bg-rose-600 cursor-pointer shadow"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300">{file?.name}</p>
              </div>
            ) : (
              <div className="space-y-3">
                <Upload className="h-8 w-8 text-sky-600 dark:text-sky-400 mx-auto" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {suite === 'verify_news'
                      ? 'Drop a newspaper photo, news cutout, or forwarded screenshot'
                      : 'Drop a portrait, selfie, or suspicious photo for deepfake check'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {suite === 'verify_news'
                      ? 'Reads Hindi, Marathi & English text using OCR and checks claims against live news'
                      : 'Checks pixels, lighting texture & manipulation hotspots with visual heatmap proof'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <label className="min-h-[42px] px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer shadow-sm">
                    <ImageIcon className="h-4 w-4" />
                    Choose image
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => acceptFile(e.target.files?.[0])}
                    />
                  </label>
                  <label className="min-h-[42px] px-4 rounded-xl bg-white dark:bg-white/10 border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-800 dark:text-white inline-flex items-center gap-2 cursor-pointer sm:hidden">
                    <Camera className="h-4 w-4" />
                    Camera
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="sr-only"
                      onChange={(e) => acceptFile(e.target.files?.[0])}
                    />
                  </label>
                </div>
              </div>
            )}
          </div>
          <input
            type="text"
            value={text}
            onChange={(e) => onTextChange(e.target.value)}
            placeholder={t.placeholders.imageCaption}
            aria-label="Optional image caption"
            className="w-full min-h-[44px] rounded-xl bg-white/90 dark:bg-slate-950/75 border border-slate-200 dark:border-white/15 px-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
          />
        </div>
      )}

      {modality === 'audio' && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            setDragOver(false);
            const dropped = e.dataTransfer.files?.[0];
            if (dropped && (dropped.type.startsWith('audio/') || /\.(mp3|wav|flac|ogg|m4a|webm|aac)$/i.test(dropped.name))) {
              e.preventDefault();
              e.stopPropagation();
              acceptFile(dropped);
            }
          }}
          className={`space-y-4 rounded-2xl border-2 border-dashed p-5 transition-colors ${
            dragOver
              ? 'border-sky-500 bg-sky-50/75 dark:bg-sky-500/15'
              : 'border-slate-300 dark:border-white/20 bg-white/75 dark:bg-slate-950/60 hover:border-slate-400'
          }`}
        >
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={recording ? stopRecording : startRecording}
                className={`min-h-[42px] px-4 rounded-xl font-semibold text-xs sm:text-sm inline-flex items-center gap-2 transition cursor-pointer ${
                  recording
                    ? 'bg-rose-600 text-white shadow'
                    : 'bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                }`}
              >
                {recording ? (
                  <>
                    <Square className="h-3.5 w-3.5 fill-white" />
                    Stop ({recSeconds}s)
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4" />
                    Record voice note
                  </>
                )}
              </button>

              <label className="min-h-[42px] px-4 rounded-xl bg-white dark:bg-white/10 border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-800 dark:text-white inline-flex items-center gap-2 cursor-pointer">
                <Upload className="h-4 w-4" />
                Upload audio
                <input
                  type="file"
                  accept="audio/*"
                  className="sr-only"
                  onChange={(e) => acceptFile(e.target.files?.[0])}
                />
              </label>
            </div>

            {file && (
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                <span className="truncate max-w-[180px]">{file.name}</span>
                <button
                  type="button"
                  onClick={() => onFileSelect(null, null)}
                  aria-label="Clear audio file"
                  className="text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          <div className="h-14 rounded-xl bg-slate-100 dark:bg-black/40 border border-slate-200 dark:border-white/10 px-4 flex items-center justify-between gap-1.5">
            {waveBars.map((h, i) => (
              <span
                key={i}
                className={`flex-1 rounded-full transition-all duration-150 ${
                  recording ? 'bg-sky-500' : file ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-white/15'
                }`}
                style={{ height: `${recording ? h : file ? 24 + (i % 5) * 11 : 16}%` }}
              />
            ))}
          </div>

          {previewUrl && <audio controls src={previewUrl} className="w-full h-10" />}
          {recError && <p className="text-xs font-medium text-amber-700 dark:text-amber-300">{recError}</p>}
        </div>
      )}

      {modality === 'video' && (
        <div className="space-y-3">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              setDragOver(false);
              const dropped = e.dataTransfer.files?.[0];
              if (dropped && (dropped.type.startsWith('video/') || /\.(mp4|mov|mkv|avi|webm|m4v)$/i.test(dropped.name))) {
                e.preventDefault();
                e.stopPropagation();
                acceptFile(dropped);
              }
            }}
            className={`rounded-2xl border-2 border-dashed p-6 text-center space-y-3 transition-colors ${
              dragOver
                ? 'border-sky-500 bg-sky-50/75 dark:bg-sky-500/15'
                : 'border-slate-300 dark:border-white/20 bg-white/60 dark:bg-slate-950/50 hover:border-slate-400'
            }`}
          >
            {previewUrl ? (
              <div className="space-y-3">
                <video
                  src={previewUrl}
                  controls
                  className="max-h-56 w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-900"
                />
                <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                  <span className="truncate">{file?.name}</span>
                  <button
                    type="button"
                    onClick={() => onFileSelect(null, null)}
                    className="text-rose-600 dark:text-rose-400 font-semibold hover:underline cursor-pointer"
                  >
                    Remove video
                  </button>
                </div>
              </div>
            ) : (
              <>
                <Video className="h-8 w-8 text-sky-600 dark:text-sky-400 mx-auto" />
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {suite === 'verify_news'
                    ? 'Upload a news clip or video forward to fact-check'
                    : 'Upload a video clip to inspect for AI face-swap or tampering'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {suite === 'verify_news'
                    ? 'Reads on-screen news tickers via OCR + listens to speech with Whisper AI'
                    : 'Scans keyframes for facial blending glitches, flicker & cloned soundtrack'}
                </p>
                <label className="min-h-[42px] px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer">
                  <Upload className="h-4 w-4" />
                  Choose video file
                  <input
                    type="file"
                    accept="video/*"
                    className="sr-only"
                    onChange={(e) => acceptFile(e.target.files?.[0])}
                  />
                </label>
              </>
            )}
          </div>
          <input
            type="text"
            value={text}
            onChange={(e) => onTextChange(e.target.value)}
            placeholder="Optional caption or claim associated with this video…"
            aria-label="Optional video caption"
            className="w-full min-h-[44px] rounded-xl bg-white/90 dark:bg-slate-950/75 border border-slate-200 dark:border-white/15 px-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
          />
        </div>
      )}
    </div>
  );
}
