# TruthLens AI — Verify First

> **Multimodal Misinformation, Phishing Link, Deepfake Image/Video, and Voice-Clone Verification Platform** with human-friendly **Explainable AI (XAI)**, live current-events grounding, and full **English · हिंदी (Hindi) · मराठी (Marathi)** localization.

---

## Live Screenshots & Sample Tests

All screenshots below were captured live from the running **TruthLens AI** full-stack app (`http://127.0.0.1:5173` + FastAPI ML backend at `http://127.0.0.1:8000`) executing real sample submissions.

### 1. Landing Hero & 3D Smartphone Verification Showcase
![TruthLens AI Landing Hero](docs/screenshots/01-landing-hero.png)

### 2. Sample Test — Live Hindi Scam Forward Verification (`Verify News`)
Testing a viral Hindi free-5G recharge forward triggers live current-events retrieval + calibrated PyTorch attribution (`98%` Fake/Risk Score, `2%` Trust):
![Verify News Verdict and Risk Gauge](docs/screenshots/02-verify-news-result.png)

Scroll down in the same report to inspect highlighted trigger spans, signed Log-Odds decision fusion, and per-detector evidence weights:
![Verify News Explainable AI Breakdown](docs/screenshots/03-verify-news-xai.png)

### 3. Sample Test — AI Portrait Deepfake Detection (`Deepfake Suite`)
Testing an AI-generated portrait across the **4-Backbone Multi-Crop Consensus** (*Haywood SwinV2*, *Dima ViT*, *SMOGY ViT*, *Ateeqq SigLIP*) plus SynthID/C2PA provenance cues:
![Deepfake Detection Consensus Proof](docs/screenshots/04-deepfake-sample-test.png)

Inspect the side-by-side **JPEG Error Level Analysis (ELA)** compression heatmap and OpenCV Haar face landmark mesh overlay:
![Deepfake ELA Heatmap and Face Landmark Mesh](docs/screenshots/05-deepfake-ela-heatmap.png)

### 4. Sample Test — AI Voice Clone Detection (`Fake Audio Suite`)
Testing a synthetic speech clip (`fake_0.flac`) with `AudioSpoofNet` (`Wav2Vec2-LA + 88-dim LFCC DSP`), Whisper speech transcription, and human-friendly acoustic proof (`96%` Fake Risk, `4%` Trust):
![Fake Audio Voice Clone Test](docs/screenshots/06-fake-audio-sample-test.png)

### 5. In-App Playable Explainer Videos & Research Hub (`Learn`)
Interactive in-app HTML5 MP4 explainer player (`960x540`) with synchronized WebVTT captions and embedded **Research & Data** benchmark tables:
![Learn Hub In-App Video Player](docs/screenshots/07-learn-inapp-video.png)

### 6. Dark Space 3D Mode, Dual Visual Controls & Evaluated Benchmarks (`Settings`)
Independent switches for **Ambient Particles** and **Space Interstellar Field** (Light & Dark themes) alongside evaluated PyTorch metrics:
![Dark Space Theme and ML Benchmarks](docs/screenshots/08-dark-space-settings-metrics.png)

### 7. Mobile Compatibility (`390x844`) & Full Multilingual Support (`हिंदी` / `मराठी` / `English`)
Verified zero horizontal overflow (`scrollWidth = 390px`) with localized controls, verdict cards, Risk Gauge, and Devanagari XAI explanations:
![Mobile Hindi Explainable AI Report](docs/screenshots/09-mobile-hindi-xai.png)

---

## Core Suites & Capabilities

| Suite | Supported Inputs | Models & Forensic Stack | Explainable Outputs |
| :--- | :--- | :--- | :--- |
| **Verify News & Claims** | Text claims, URLs, Newspaper/Screenshot images, News video clips | PyTorch `ResidualMLP` (42 epochs) + Sparse TF-IDF Log-Odds + `PhishingURLNet` (36 epochs) + Indic `EasyOCR` + Groq `Whisper-large-v3-turbo` + Live Google News & PIB/IFCN RSS (`openai/gpt-oss-120b` grounding) | Phrase risk highlights, live news citations, clickable domain/HTTP probe metrics, OCR/speech transcripts |
| **Deepfake Detection** | Photos, AI portraits, MP4/MOV video clips | Multi-crop **4-Backbone Ensemble** (`Haywood SwinV2`, `Dima ViT`, `SMOGY ViT`, `Ateeqq SigLIP`) + `ImageDeepfakeNet v3` (48 epochs) + 2D-FFT / SRM / RGB-noise physics + JPEG ELA + OpenCV Temporal Flicker | Per-backbone full vs face-crop agreement bars, ELA heatmap preview, face landmark mesh overlay, EXIF/C2PA tags |
| **Fake Audio Detection** | `.mp3`, `.wav`, `.flac`, `.webm` uploads or live mic recording | `AudioSpoofNet` (48 epochs) combining `Wav2Vec2-LA` (`Vansh180/deepfake-audio-wav2vec2`) embeddings + 88-dim LFCC/Spectral Flatness/Flux DSP + `ffmpeg` 16kHz PCM + Groq Whisper | Spoken transcript, spectral flatness & ZCR jitter telemetry, plain-language clone proof cards |
| **Learn & Literacy** | Guides, Research Reports, AI Explainer Videos | Self-hosted MP4 video explainers (`public/videos/`) + localized WebVTT captions + empirical benchmark breakdowns | In-app video player, Research Methodology & Sample Scope tabs, actionable checklists |

---

## Observed ML Evaluation (`backend/benchmark_report.json`)

Evaluated via `SATYACHECK_OFFLINE_EVAL=1 python -u -m backend.evaluate` (offline benchmark run bypassing external live news fetches):

- **Overall Evaluated Multimodal Accuracy:** `99.36%`
- **Multilingual Text (5-fold Stratified CV, 180 samples):** `98.89%` Accuracy | `98.88%` Macro-F1 | `100.0%` Checkpoint Accuracy
  - **Hindi:** `100.0%` (`52` samples) | **Marathi:** `100.0%` (`47` samples) | **Hinglish:** `100.0%` (`39` samples) | **English:** `95.24%` (`42` samples)
  - Trained 42 epochs on 11,077 samples combining *Constraint@AAAI Hindi*, *IFND*, and curated Indic forwards (`ROC-AUC 0.9881`, `ECE 0.0138`)
- **Phishing / Scam URL Classifier (5-fold CV, 48 samples):** `97.92%` Accuracy | Trained 36 epochs on 22,860 URLs from *UCI PhiUSIIL* + Indian scam URLs (`ROC-AUC 0.998`)
- **Image ELA & Deepfake Suite:** `100.0%` (`20` eval samples, `96%` on `public/images/deepfake-anchor.jpg`) | `ImageDeepfakeNet v3` trained 48 epochs across balanced *Parveshiiii/AI-vs-Real*, *eddyfox8812/ai-vs-real-2k-images*, & *JamieWithofs/Deepfake-and-real-images* (`ROC-AUC 1.0`, `87.8%` unseen generalization eval)
- **Audio Spoofing (`AudioSpoofNet`):** `100.0%` (`20` samples across 16 held-out real human vs ElevenLabs/Polly/Kokoro/Hume FLAC clips + carrier checks; trained 48 epochs on 307 clips, `ROC-AUC 0.9946`)
- **Video Temporal / Face-Mesh Forensics:** `100.0%` (`20` synthetic/tampered frame sequences)
- **API Integration Checks:** `6/6` FastAPI endpoints verified passing

---

## Project Structure

```text
TruthLenss/
├── src/
│   ├── components/
│   │   ├── app/          # AppShell workspace sidebar/header, ResultView, HumanProofSection, ExplainablePanel, UserSettingsModal
│   │   ├── auth/         # AuthCard (Firebase Email + Google + Guest trial)
│   │   ├── landing/      # Navbar, SuiteShowcase, HowItWorks, BentoDetect, LearnCarousel, LiveMiniDemo, StatsAndSafety
│   │   └── ui/           # BrandLogo, GlassCard, MagneticButton, ParticlesBackground, RiskGauge, HighlightedText
│   ├── data/             # Localized Learn catalog (guides, research reports, MP4 video cues)
│   ├── i18n/             # Full EN / हिं / मरा dictionaries (translations.ts, uiCopy.ts, landingCopy.ts)
│   ├── pages/            # CheckPage, HistoryPage, LearnPage, SettingsPage, LandingPage
│   ├── scenes/           # Interactive Three.js 3D Starfield & 3D Phone Mockup
│   ├── services/         # FastAPI client, offline fallback heuristics, Firebase Auth/Firestore sync
│   └── store/            # Zustand state store (auth, checks history, EN/HI/MR language, Light/Dark, Space/Particles)
├── backend/
│   ├── main.py           # FastAPI endpoints (/api/v1/health, /metrics, /analyze/{text,link,image,audio,video})
│   ├── evaluate.py       # Cross-validation & multimodal integration test runner
│   ├── train_models.py   # PyTorch ResidualMLP text & PhishingURLNet trainer
│   ├── train_image.py    # 4-Backbone Multi-Crop ImageDeepfakeNet v3 trainer
│   ├── train_audio.py    # Wav2Vec2 + LFCC AudioSpoofNet trainer
│   ├── benchmark_report.json
│   └── ml/               # text_model, link_analyzer, media_forensics, vision_ensemble, groq_verifier, live_news, xai
├── public/
│   ├── images/           # Sample visual assets
│   └── videos/           # Self-hosted H.264 explainer MP4 videos for the Learn hub
├── docs/screenshots/     # Live Playwright-captured UI & sample-test screenshots
└── firestore.rules       # User-isolated Cloud Firestore security rules
```

---

## Setup & Run Locally

### Prerequisites
- **Node.js 18+** and npm
- **Python 3.10+** (`pip install -r backend/requirements.txt`)
- Optional ML/multimodal extras (installed on full ML environments): `torch`, `transformers`, `easyocr`, `ffmpeg` (for MP3/WebM/MP4 audio track decoding)
- Optional **Groq API Key** for live Whisper transcription and `openai/gpt-oss-120b` news grounding

### 1. Configure Environment Variables

Copy the example environment file and insert your own Groq API key (`backend/.env` is gitignored):

```bash
cp backend/.env.example backend/.env
```

```env
GROQ_API_KEY=your_groq_api_key_here
```

### 2. Start the FastAPI Backend (`port 8000`)

```bash
pip install -r backend/requirements.txt
# Optional: train neural checkpoints & generate offline benchmark_report.json
# SATYACHECK_OFFLINE_EVAL=1 python -u -m backend.evaluate
python -u -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

> Note: Raw training parquets (`backend/data/raw/`) and large weight checkpoints (`backend/checkpoints/`) are excluded from Git tracking via `.gitignore`. You can regenerate local checkpoints with `backend/train_models.py`, `backend/train_image.py`, and `backend/train_audio.py`.

### 3. Start the Frontend (`port 5173`)

```bash
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```

Open **http://127.0.0.1:5173/** in your browser.

### 4. Lint & Production Build

```bash
npm run lint
npm run build
```

### 5. Deploy on Vercel

`vercel.json` is pre-configured for the Vite React SPA (`buildCommand`, `outputDirectory: "dist"`, SPA client-side route rewrites, and MP4 video streaming headers).

1. Import **`corsal2006/TruthlensAI`** into Vercel (framework preset: **Vite**).
2. *(Optional)* Add an Environment Variable **`VITE_API_BASE_URL`** pointing to your hosted FastAPI backend URL (e.g., `https://your-fastapi-host.example.com`) so all multimodal PyTorch/Groq endpoints run live. When omitted in production, TruthLens AI seamlessly runs browser heuristic verification.

---

## FastAPI Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Service status check |
| `GET` | `/api/v1/metrics` | Returns `backend/benchmark_report.json` metrics & training curves |
| `POST` | `/api/v1/analyze/text` | Analyzes claim text (`{ text, suite, uiLanguage }`) with XAI tokens + live news |
| `POST` | `/api/v1/analyze/link` | Analyzes URL (`{ url, caption, suite, uiLanguage }`) with DNS/HTTP form trap probe |
| `POST` | `/api/v1/analyze/image` | Multipart upload (`file`, `caption`, `suite`, `uiLanguage`) for deepfake & OCR news check |
| `POST` | `/api/v1/analyze/audio` | Multipart upload (`file`, `caption`, `suite`, `uiLanguage`) for voice-clone & Whisper check |
| `POST` | `/api/v1/analyze/video` | Multipart upload (`file`, `caption`, `suite`, `uiLanguage`) for face deepfake, ticker OCR & speech check |

---

## Disclaimer

TruthLens AI provides **calibrated credibility risk & forensic confidence signals**, not absolute legal/editorial truth judgments. Always cross-verify critical claims with primary official announcements and independent newsrooms.
