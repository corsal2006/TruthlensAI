# TruthLens AI FastAPI Multimodal Backend — Google Cloud Run Production Image (CPU, 8 GiB, 4 vCPU)
FROM python:3.11-slim-bookworm

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    USE_TF=0 \
    USE_TORCH=1 \
    TF_ENABLE_ONEDNN_OPTS=0 \
    HOME=/app \
    HF_HOME=/app/.cache/huggingface \
    HF_HUB_CACHE=/app/.cache/huggingface/hub \
    PORT=8080

# System codecs & OpenCV/PyTorch runtime libs (FFmpeg required for compressed audio & video audio extraction)
RUN apt-get update && apt-get install -y --no-install-recommends \
      ffmpeg \
      libglib2.0-0 \
      libgomp1 \
      libgl1 \
    && rm -rf /var/lib/apt/lists/* \
    && ffmpeg -version >/dev/null 2>&1

# Run as non-root user with writeable cache/tmp under /app ($HOME=/app matches EasyOCR Path.home())
RUN useradd --create-home --shell /bin/bash appuser \
    && mkdir -p /app/.cache/huggingface/hub /app/.EasyOCR/model /app/backend \
    && chown -R appuser:appuser /app

WORKDIR /app

# Install CPU-only PyTorch + TorchVision first so easyocr never pulls ~2.5 GB CUDA wheels from PyPI
COPY --chown=appuser:appuser backend/requirements.txt /app/backend/requirements.txt
RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu \
         torch==2.9.1 torchvision==0.24.1 \
    && pip install --no-cache-dir -r /app/backend/requirements.txt

USER appuser

# Pre-bake all 4 HuggingFace image deepfake backbones (~1.76 GB) into image layer (no request-time downloads)
RUN python -c "\
from transformers import AutoImageProcessor, AutoModelForImageClassification; \
repos = [ \
    'haywoodsloan/ai-image-detector-deploy', \
    'dima806/deepfake_vs_real_image_detection', \
    'Smogy/SMOGY-Ai-images-detector', \
    'Ateeqq/ai-vs-human-image-detector', \
]; \
[ \
    (AutoImageProcessor.from_pretrained(r, use_fast=True), \
     AutoModelForImageClassification.from_pretrained(r), \
     print('Cached HF vision repo:', r)) \
    for r in repos \
]"

# Pre-bake EasyOCR CRAFT detector + Devanagari (hi/mr/en) recognizer (~285 MB) into /app/.EasyOCR
RUN python -c "\
import easyocr, glob, os; \
easyocr.Reader(['hi', 'mr', 'en'], gpu=False, verbose=False, download_enabled=True); \
[os.remove(z) for z in glob.glob('/app/.EasyOCR/model/*.zip')]; \
print('Cached EasyOCR models:', sorted(os.listdir('/app/.EasyOCR/model')))"

# Copy full gitignored local checkpoints (~551.6 MB) cleanly before volatile Python modules
COPY --chown=appuser:appuser backend/checkpoints /app/backend/checkpoints

# Copy backend inference runtime code & dataset index (backend/data/raw is excluded via .dockerignore)
COPY --chown=appuser:appuser backend/__init__.py backend/benchmark_report.json backend/main.py backend/.env.example /app/backend/
COPY --chown=appuser:appuser backend/data /app/backend/data
COPY --chown=appuser:appuser backend/ml /app/backend/ml

# Build-time fail-fast verification: ensure ALL full checkpoints, HF caches, EasyOCR, Haar XML & FFmpeg exist
RUN python -c "\
import os, shutil, cv2; \
from pathlib import Path; \
ckpt = Path('/app/backend/checkpoints'); \
required = [ \
    'text_mlp.pt', 'text_artifacts.pkl', \
    'link_net.pt', 'link_artifacts.pkl', \
    'image_deepfake_mlp.pt', 'image_artifacts.pkl', 'image_lite_mnv3.pt', \
    'wav2vec2_la_deepfake/model.safetensors', 'audio_spoof_mlp.pt', 'audio_artifacts.pkl', \
    'audio_lfcc_mlp.pt', 'audio_lfcc_artifacts.pkl', \
]; \
missing = [r for r in required if not (ckpt / r).is_file()]; \
assert not missing, f'Missing checkpoints: {missing}'; \
assert (ckpt / 'wav2vec2_la_deepfake/model.safetensors').stat().st_size > 350_000_000; \
assert shutil.which('ffmpeg'), 'FFmpeg binary missing'; \
from backend.ml.vision_ensemble import VISION_REPOS, load_vision_backbones; \
bbs = load_vision_backbones(local_only=True); \
assert len(bbs) == len(VISION_REPOS), f'Expected {len(VISION_REPOS)} HF vision backbones, got {len(bbs)}'; \
actual_ocr = sorted(os.listdir('/app/.EasyOCR/model')); \
print('Actual files in /app/.EasyOCR/model:', actual_ocr); \
ocr_files = {'craft_mlt_25k.pth', 'devanagari.pth'}; \
assert ocr_files.issubset(set(actual_ocr)), f'EasyOCR models missing: expected {ocr_files}, got {actual_ocr}'; \
from backend.ml.media_forensics import _get_easyocr_reader; \
ocr_reader = _get_easyocr_reader(); \
assert ocr_reader is not None and ocr_reader.download_enabled is False and ocr_reader.model_lang == 'devanagari', 'EasyOCR offline hi/mr/en init failed'; \
from backend.ml.neural_arch import get_haar_face_cascade; \
assert not get_haar_face_cascade().empty(); \
from backend.main import app; \
print('CONTAINER_VERIFICATION_OK routes=', len(app.routes))"

EXPOSE 8080

# Honor Cloud Run injected $PORT with single worker matching --concurrency=1 and shared ~4.6 GiB model memory
CMD ["sh", "-c", "exec uvicorn backend.main:app --host 0.0.0.0 --port ${PORT:-8080} --workers 1 --timeout-keep-alive 120"]
