"""
FastAPI Backend for TruthLens AI Explainable Multimodal Misinformation Detector.
Endpoints:
  GET  /
  GET  /health
  GET  /docs
  GET  /openapi.json
  GET  /api/v1/health
  GET  /api/v1/metrics
  POST /api/v1/analyze/text
  POST /api/v1/analyze/link
  POST /api/v1/analyze/image
  POST /api/v1/analyze/audio
  POST /api/v1/analyze/video
"""

from __future__ import annotations

import asyncio
import json
import logging
import os
import re
import threading
import time
import uuid
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import cv2

from backend.ml.groq_verifier import verify_with_groq_and_live_news
import backend.ml.link_analyzer as link_module
from backend.ml.link_analyzer import get_link_engine
from backend.ml.media_forensics import (
    analyze_audio_bytes,
    analyze_image_bytes,
    analyze_video_bytes,
    get_media_model_status,
    warmup_media_models,
)
from backend.ml.neural_arch import CHECKPOINT_DIR, get_haar_face_cascade
import backend.ml.text_model as text_module
from backend.ml.text_model import get_text_engine
from backend.ml.xai import (
    build_evidence_factor,
    build_human_proofs,
    fuse_with_live_verification,
    localize_result_xai,
    risk_level_from_score,
)

MAX_TEXT_CHARS = 8000
MAX_URL_CHARS = 2048
MAX_IMAGE_BYTES = 15 * 1024 * 1024
MAX_AUDIO_BYTES = 25 * 1024 * 1024
MAX_VIDEO_BYTES = 60 * 1024 * 1024


logger = logging.getLogger("truthlens.api")


@asynccontextmanager
async def _lifespan(_app: FastAPI):
    def _warm() -> None:
        try:
            get_text_engine()
            get_link_engine()
            if os.environ.get("SATYACHECK_OFFLINE_EVAL") != "1":
                warmup_media_models()
        except Exception as exc:
            logger.warning("Background model warmup encountered an issue: %s", exc)

    threading.Thread(target=_warm, daemon=True).start()
    yield


app = FastAPI(title="TruthLens AI Explainable Multimodal ML API", version="2.2.0", lifespan=_lifespan)

ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
    "https://truthlens-orcin-two.vercel.app",
]
extra_origins = os.environ.get("TRUTHLENS_ALLOWED_ORIGINS", "")
if not extra_origins:
    _env_file = Path(__file__).resolve().parent / ".env"
    if _env_file.exists():
        for _line in _env_file.read_text(encoding="utf-8", errors="ignore").splitlines():
            if _line.strip().startswith("TRUTHLENS_ALLOWED_ORIGINS="):
                extra_origins = _line.split("=", 1)[1].strip().strip('"').strip("'")
                break
for _raw_origin in extra_origins.split(","):
    _clean_origin = _raw_origin.strip().rstrip("/")
    if _clean_origin and _clean_origin != "*" and _clean_origin not in ALLOWED_ORIGINS:
        ALLOWED_ORIGINS.append(_clean_origin)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Accept"],
)


_RATE_LOCK = threading.Lock()
_RATE_BUCKETS: dict[str, deque[float]] = defaultdict(deque)
RATE_LIMIT_WINDOW_SEC = 60.0
RATE_LIMIT_MAX_REQ = int(os.environ.get("SATYACHECK_RATE_LIMIT", "180"))

_DOCS_CSP = (
    "default-src 'self'; "
    "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; "
    "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://fonts.googleapis.com; "
    "font-src 'self' data: https://fonts.gstatic.com https://cdn.jsdelivr.net; "
    "img-src 'self' data: https://fastapi.tiangolo.com https://cdn.jsdelivr.net; "
    "connect-src 'self'; "
    "worker-src 'self' blob:; "
    "object-src 'none'; "
    "base-uri 'self'; "
    "frame-ancestors 'none'"
)


@app.middleware("http")
async def _security_and_rate_limit(request: Request, call_next):
    # Sliding-window per-IP rate limiting for concurrent abuse protection (bypassed in TestClient unit tests unless enabled)
    client_host = request.client.host if request.client else "local"
    if (
        request.url.path.startswith("/api/v1/analyze")
        and client_host != "testclient"
        and os.environ.get("SATYACHECK_DISABLE_RATE_LIMIT") != "1"
    ):
        now = time.monotonic()
        with _RATE_LOCK:
            dq = _RATE_BUCKETS[client_host]
            while dq and now - dq[0] > RATE_LIMIT_WINDOW_SEC:
                dq.popleft()
            if len(dq) >= RATE_LIMIT_MAX_REQ:
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Too many requests from this IP. Please retry in a few seconds."},
                    headers={"Retry-After": "10"},
                )
            dq.append(now)

    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), geolocation=()"

    path = request.url.path
    if path in ("/docs", "/docs/oauth2-redirect", "/redoc"):
        response.headers["Content-Security-Policy"] = _DOCS_CSP
    elif path in ("/openapi.json", "/", "/health"):
        response.headers["Content-Security-Policy"] = "frame-ancestors 'none'"
    else:
        response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'"
    return response


def _safe_ext(filename: str | None, default: str) -> str:
    raw_ext = Path(filename or "").suffix
    cleaned = re.sub(r"[^a-zA-Z0-9.]", "", raw_ext)[:10]
    return cleaned if cleaned.startswith(".") and len(cleaned) >= 2 else default


def _validate_upload_magic(raw: bytes, expected: str) -> None:
    """Reject spoofed executables, HTML/PHP scripts, or PDFs masquerading as media files."""
    if len(raw) < 12:
        raise HTTPException(status_code=400, detail=f"Uploaded {expected} file is empty or corrupted.")
    head = raw[:32].lstrip()
    low = head.lower()
    if raw[:2] == b"MZ" or raw[:4] == b"\x7fELF" or low.startswith((b"<!doctype", b"<html", b"<script", b"<?php")):
        raise HTTPException(status_code=415, detail=f"Rejected unsafe or invalid {expected} payload.")


def _normalize_suite(raw: str | None, default: str = "verify_news") -> str:
    val = (raw or "").strip().lower()
    return val if val in ("verify_news", "deepfake", "fake_audio") else default


async def _read_bounded_upload(upload: UploadFile, max_bytes: int, label: str) -> bytes:
    raw = await upload.read(max_bytes + 1)
    if len(raw) > max_bytes:
        mb = max_bytes // (1024 * 1024)
        raise HTTPException(status_code=413, detail=f"{label} exceeds maximum allowed size ({mb} MB).")
    return raw


BENCHMARK_PATH = Path(__file__).resolve().parent / "benchmark_report.json"


class TextRequest(BaseModel):
    text: str
    suite: Optional[str] = "verify_news"
    uiLanguage: Optional[str] = "en"


class LinkRequest(BaseModel):
    url: str
    caption: Optional[str] = ""
    suite: Optional[str] = "verify_news"
    uiLanguage: Optional[str] = "en"


def _build_health_payload(*, include_models: bool = False) -> dict:
    text_warm = text_module._singleton is not None
    link_warm = link_module._link_engine is not None
    text_ckpt = (
        (CHECKPOINT_DIR / "text_mlp.pt").exists()
        or (CHECKPOINT_DIR / "text_lite_mlp.pt").exists()
    )
    link_ckpt = (CHECKPOINT_DIR / "link_net.pt").exists() and (
        (CHECKPOINT_DIR / "link_artifacts.pkl").exists()
        or (CHECKPOINT_DIR / "link_artifacts.pkl.gz").exists()
    )
    payload: dict = {
        "status": "ok",
        "engine": "TruthLensAI-XAI-PyTorch-Groq-LiveNews",
        "opencvVersion": getattr(cv2, "__version__", "unknown"),
        "textNeural": bool(text_module._singleton.artifacts.using_neural_checkpoint if text_warm else text_ckpt),
        "linkNeural": bool(link_module._link_engine.using_neural_checkpoint if link_warm else link_ckpt),
        "textEngineWarmed": text_warm,
        "linkEngineWarmed": link_warm,
    }
    if include_models:
        payload["models"] = get_media_model_status()
    return payload


@app.get("/")
def root() -> dict:
    return {
        "service": app.title,
        "version": app.version,
        "status": "ok",
        "docs": app.docs_url,
        "redoc": app.redoc_url,
        "openapi": app.openapi_url,
        "health": "/health",
        "apiHealth": "/api/v1/health",
        "readiness": "/api/v1/readiness",
        "metrics": "/api/v1/metrics",
    }


@app.get("/health")
def root_health() -> dict:
    return _build_health_payload(include_models=False)


@app.get("/api/v1/health")
def health() -> dict:
    return _build_health_payload(include_models=True)


@app.get("/api/v1/readiness")
def readiness() -> dict:
    return {
        **_build_health_payload(include_models=True),
        "haarCascadePresent": bool(getattr(cv2, "data", None) and os.path.exists(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")),
    }


@app.get("/api/v1/metrics")
def metrics() -> dict:
    if BENCHMARK_PATH.exists():
        return json.loads(BENCHMARK_PATH.read_text(encoding="utf-8"))
    return {"status": "not_evaluated_yet"}


@app.post("/api/v1/analyze/text")
async def analyze_text(req: TextRequest) -> dict:
    if not req.text.strip():
        raise HTTPException(status_code=400, detail="Text input cannot be empty.")
    if len(req.text) > MAX_TEXT_CHARS:
        raise HTTPException(status_code=413, detail=f"Text exceeds {MAX_TEXT_CHARS} characters.")

    suite = _normalize_suite(req.suite, "verify_news")
    t0 = time.perf_counter()

    req_lang = (req.uiLanguage or "en").strip().lower()

    def _run_sync():
        res = get_text_engine().predict(req.text)
        live_res = verify_with_groq_and_live_news(
            claim_text=req.text,
            modality="text",
            language=res["language"],
            local_risk_score=res["riskScore"],
            ui_language=req_lang,
        )
        return res, live_res

    res, live_res = await asyncio.to_thread(_run_sync)
    fused_score, conf, explanation, factors, summary, live_payload = fuse_with_live_verification(
        local_score=res["riskScore"],
        local_explanation=res["explanation"],
        local_confidence=res["confidence"],
        evidence_factors=list(res["evidenceFactors"]),
        model_summary=dict(res["modelSummary"]),
        live_res=live_res,
        has_strong_local_cues=len(res["highlightedPhrases"]) >= 2,
    )
    summary["inferenceMs"] = round((time.perf_counter() - t0) * 1000)
    mod_scores = {"text": fused_score, "image": None, "audio": None, "video": None}
    human_proofs = build_human_proofs(
        modality="text",
        suite=suite,
        risk_score=fused_score,
        explanation=explanation,
        live_verification=live_payload,
        highlighted_phrases=res["highlightedPhrases"],
        modality_scores=mod_scores,
    )

    return localize_result_xai({
        "id": f"chk_{uuid.uuid4().hex[:10]}",
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "suite": suite,
        "modality": "text",
        "inputPreview": req.text[:120] + ("…" if len(req.text) > 120 else ""),
        "originalText": req.text,
        "riskScore": fused_score,
        "reliabilityScore": 100 - fused_score,
        "riskLevel": risk_level_from_score(fused_score),
        "confidence": conf,
        "language": res["language"],
        "highlightedPhrases": res["highlightedPhrases"],
        "matchedFactCheck": res["matchedFactCheck"],
        "modalityScores": mod_scores,
        "explanation": explanation,
        "humanProofs": human_proofs,
        "evidenceFactors": factors,
        "tokenAttributions": res["tokenAttributions"],
        "liveVerification": live_payload,
        "modelSummary": summary,
    }, req_lang)


@app.post("/api/v1/analyze/link")
async def analyze_link(req: LinkRequest) -> dict:
    if not req.url.strip():
        raise HTTPException(status_code=400, detail="URL input cannot be empty.")
    if len(req.url) > MAX_URL_CHARS:
        raise HTTPException(status_code=413, detail=f"URL exceeds {MAX_URL_CHARS} characters.")
    if req.caption and len(req.caption) > MAX_TEXT_CHARS:
        raise HTTPException(status_code=413, detail=f"Caption exceeds {MAX_TEXT_CHARS} characters.")

    suite = _normalize_suite(req.suite, "verify_news")
    t0 = time.perf_counter()

    def _run_sync():
        link_res = get_link_engine().analyze(req.url, fetch_live=True)
        caption_res = get_text_engine().predict(req.caption) if req.caption and req.caption.strip() else None
        return link_res, caption_res

    link_res, caption_res = await asyncio.to_thread(_run_sync)

    score = link_res["riskScore"]
    evidence_factors = list(link_res["evidenceFactors"])
    token_attrs = list(link_res["tokenAttributions"])
    summary = dict(link_res["modelSummary"])

    if caption_res:
        score = round(max(score, score * 0.65 + caption_res["riskScore"] * 0.35))
        evidence_factors.append(
            build_evidence_factor(
                factor_id="link-caption-nlp",
                name="Accompanying Caption Text Risk",
                category="linguistic",
                score=caption_res["riskScore"],
                weight=0.35,
                raw_value=f"{caption_res['riskScore']}% ({caption_res['language']})",
                detail=caption_res["explanation"],
            )
        )
        token_attrs = (token_attrs + caption_res["tokenAttributions"])[:10]

    live_info = link_res["liveLinkInfo"]
    page_context = " | ".join(
        filter(
            None,
            [
                req.caption.strip() if req.caption else "",
                live_info.get("pageTitle") or "",
                req.url,
            ],
        )
    )
    is_trusted_allowlist = link_res["riskScore"] <= 12 and (
        caption_res is None or caption_res["riskScore"] < 35
    )
    req_lang = (req.uiLanguage or "en").strip().lower()
    live_res = await asyncio.to_thread(
        verify_with_groq_and_live_news,
        claim_text=page_context,
        modality="link",
        language=caption_res["language"] if caption_res else "English",
        local_risk_score=score,
        ui_language=req_lang,
        forensics_context=(
            f"URL host={link_res['host']}, PhishingURLNet risk={link_res['riskScore']}%, "
            f"TRUSTED_OFFICIAL_ALLOWLIST={is_trusted_allowlist}, "
            f"HTTP={live_info.get('httpStatus')}, TLS={live_info.get('tlsHttps')}, credForm={live_info.get('hasPasswordOrOtpForm')}"
        ),
    )

    phrases = link_res["signals"] + (caption_res["highlightedPhrases"] if caption_res else [])
    fused_score, conf, explanation, factors, summary, live_payload = fuse_with_live_verification(
        local_score=score,
        local_explanation=link_res["explanation"],
        local_confidence=link_res["confidence"],
        evidence_factors=evidence_factors,
        model_summary=summary,
        live_res=live_res,
        media_score=link_res["riskScore"] if link_res["riskScore"] >= 70 else None,
        has_strong_local_cues=len(phrases) >= 2,
        trusted_safe=is_trusted_allowlist,
    )
    summary["inferenceMs"] = round((time.perf_counter() - t0) * 1000)
    mod_scores = {
        "text": caption_res["riskScore"] if caption_res else fused_score,
        "image": None,
        "audio": None,
        "video": None,
    }
    human_proofs = build_human_proofs(
        modality="link",
        suite=suite,
        risk_score=fused_score,
        explanation=explanation,
        live_verification=live_payload,
        live_link_info=live_info,
        highlighted_phrases=phrases,
        modality_scores=mod_scores,
    )

    return localize_result_xai({
        "id": f"chk_{uuid.uuid4().hex[:10]}",
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "suite": suite,
        "modality": "link",
        "inputPreview": req.url[:120],
        "originalText": f"{req.url}" + (f"\n\nCaption: {req.caption}" if req.caption else ""),
        "riskScore": fused_score,
        "reliabilityScore": 100 - fused_score,
        "riskLevel": risk_level_from_score(fused_score),
        "confidence": conf,
        "language": caption_res["language"] if caption_res else "English",
        "highlightedPhrases": phrases,
        "matchedFactCheck": caption_res["matchedFactCheck"] if caption_res else None,
        "modalityScores": mod_scores,
        "explanation": explanation,
        "humanProofs": human_proofs,
        "evidenceFactors": factors,
        "tokenAttributions": token_attrs,
        "liveLinkInfo": live_info,
        "liveVerification": live_payload,
        "modelSummary": summary,
    }, req_lang)


@app.post("/api/v1/analyze/image")
async def analyze_image(
    file: Optional[UploadFile] = File(default=None),
    caption: str = Form(default=""),
    suite: str = Form(default="verify_news"),
    uiLanguage: str = Form(default="en"),
) -> dict:
    if file is None and not caption.strip():
        raise HTTPException(status_code=400, detail="Provide an image file or caption.")
    if len(caption) > MAX_TEXT_CHARS:
        raise HTTPException(status_code=413, detail=f"Caption exceeds {MAX_TEXT_CHARS} characters.")

    norm_suite = _normalize_suite(suite, "verify_news")
    t0 = time.perf_counter()
    img_meta: dict = {
        "imageScore": None,
        "elaPreviewUrl": None,
        "faceOverlayUrl": None,
        "ocrText": "",
        "evidenceFactors": [],
        "modelsUsed": [],
    }
    if file is not None:
        raw = await _read_bounded_upload(file, MAX_IMAGE_BYTES, "Image upload")
        _validate_upload_magic(raw, "image")
        run_ocr = norm_suite != "deepfake"
        img_meta = await asyncio.to_thread(analyze_image_bytes, raw, run_ocr=run_ocr)

    ocr_text = (img_meta.get("ocrText") or "").strip()
    user_caption = caption.strip()
    combined_text = "\n".join(filter(None, [ocr_text, user_caption])).strip()

    text_res = await asyncio.to_thread(get_text_engine().predict, combined_text) if combined_text else None
    img_score = img_meta.get("imageScore")
    text_score = text_res["riskScore"] if text_res else None
    has_face_deepfake = (img_meta.get("facesDetected") or 0) > 0 and isinstance(img_score, int) and img_score >= 68

    if norm_suite == "deepfake" and img_score is not None:
        local_fused = img_score
        effective_media_score = img_score
    elif norm_suite == "verify_news" and text_score is not None and len(ocr_text) >= 12 and not has_face_deepfake:
        # Digital news graphic cards, newspaper clippings & crisp text screenshots in Verify News
        # naturally exhibit sharp font edges (high block contrast); evaluate the extracted claim directly.
        local_fused = text_score
        effective_media_score = None
    elif img_score is not None and text_score is not None:
        local_fused = round(max(img_score, text_score) * 0.60 + ((img_score + text_score) / 2.0) * 0.40)
        effective_media_score = img_score
    elif img_score is not None:
        local_fused = img_score
        effective_media_score = img_score
    else:
        local_fused = text_score or 20
        effective_media_score = None

    evidence_factors = list(img_meta.get("evidenceFactors", []))
    if text_res:
        evidence_factors.append(
            build_evidence_factor(
                factor_id="img-ocr-caption-nlp",
                name="EasyOCR & Caption Text Classifier",
                category="ocr" if ocr_text else "linguistic",
                score=text_res["riskScore"],
                weight=0.40,
                raw_value=f"{text_res['riskScore']}% ({text_res['language']})",
                detail=(
                    f"Extracted Indic/English OCR text ({len(ocr_text)} chars) analyzed by PyTorch ResidualMLP: {text_res['explanation']}"
                    if ocr_text
                    else f"Caption text analyzed by PyTorch ResidualMLP: {text_res['explanation']}"
                ),
            )
        )
    elif norm_suite != "deepfake":
        evidence_factors.append(
            build_evidence_factor(
                factor_id="img-ocr-empty",
                name="EasyOCR Indic Text Extraction",
                category="ocr",
                score=15.0,
                weight=0.05,
                impact="neutral",
                raw_value="No embedded text",
                detail="No legible Devanagari or Latin overlay text was found inside this image; verdict relies on visual & AI forensics.",
            )
        )

    img_name = file.filename if file and file.filename else "Uploaded image"
    display_text = combined_text or f"[Visual analysis only — no embedded OCR text extracted from {img_name}]"
    vit_note = (
        f"Neural AI image detector scored {round(img_meta['deepfakeVitProb'] * 100, 1)}% synthetic likelihood; "
        if img_meta.get("deepfakeVitProb") is not None
        else (
            "[Neural Deepfake Detector Unavailable on 512MB Tier — Inconclusive] "
            if img_meta.get("neuralUnavailableInconclusive")
            else ""
        )
    )
    local_explanation = (
        f"{vit_note}Compression hotspot ratio = {img_meta.get('hotspotRatio', 'N/A')}x, texture detail var = {img_meta.get('laplacianVariance', 'N/A')}."
        + (f" Faces detected: {img_meta.get('facesDetected')}." if img_meta.get("facesDetected") else "")
        + (f" Extracted OCR text ({text_res['language']}) scored {text_res['riskScore']}%." if ocr_text and text_res else "")
    )
    has_img_nn = img_meta.get("deepfakeVitProb") is not None
    img_unavailable = bool(img_meta.get("neuralUnavailableInconclusive"))
    img_neural_status = str(img_meta.get("neuralStatus") or "unavailable")
    img_engine_label = (
        "Multi-Backbone Deepfake Net + JPEG ELA"
        if img_neural_status == "ensemble_4bb"
        else (
            "PyTorch ImageLiteMobileNetNet (MobileNetV3 + Spectral) + JPEG ELA"
            if img_neural_status == "mobilenetv3_dual_crop_spectral"
            else (
                "ViT Deepfake Vision Transformer + JPEG ELA"
                if has_img_nn
                else "OpenCV ELA + 2D-FFT + Haar Face Forensics (Neural Unavailable)"
            )
        )
    )
    img_fusion_label = (
        (
            "MobileNetV3 Dual-Crop + 24-dim Spectral & ELA Calibration"
            if img_neural_status == "mobilenetv3_dual_crop_spectral"
            else "Visual Deepfake & Tampering Calibration"
        )
        if norm_suite == "deepfake" and has_img_nn
        else "Neural Vision Unavailable — Heuristic ELA & Spectral Forensics Only"
        if norm_suite == "deepfake"
        else (
            "60% Max(Visual, OCR-Text) + 40% Mean(Visual, OCR-Text)"
            if text_res
            else (
                f"{img_engine_label} + Texture"
                if has_img_nn
                else "OpenCV ELA + 2D-FFT Spectral Forensics (Neural Unavailable)"
            )
        )
    )
    base_summary = {
        "primaryEngine": img_engine_label + (" + Indic OCR" if ocr_text else ""),
        "secondaryModels": list(img_meta.get("modelsUsed", [])) + (["PyTorch ResidualMLP Text Engine"] if text_res else []),
        "fusionFormula": img_fusion_label,
        "neuralModelAvailable": has_img_nn or bool(text_res and norm_suite == "verify_news" and not has_face_deepfake),
        "neuralStatus": img_neural_status,
        "neuralUnavailableInconclusive": img_unavailable and norm_suite == "deepfake",
        "unavailableReason": img_meta.get("unavailableReason"),
        "inferenceMs": img_meta.get("inferenceMs", 0),
    }

    forensics_ctx = (
        f"Visual image forensics={img_score}%, AI prob={img_meta.get('deepfakeVitProb')}, ELA hotspot={img_meta.get('hotspotRatio')}x."
        if effective_media_score is not None
        else f"Screenshot / newspaper card read cleanly with Indic EasyOCR ({len(ocr_text)} chars) and no localized JPEG splice tampering."
    )
    req_lang = (uiLanguage or "en").strip().lower()
    live_res = (
        await asyncio.to_thread(
            verify_with_groq_and_live_news,
            claim_text=combined_text,
            modality="image",
            language=text_res["language"] if text_res else "English",
            local_risk_score=local_fused,
            forensics_context=forensics_ctx,
            ui_language=req_lang,
        )
        if combined_text and norm_suite != "deepfake"
        else None
    )

    base_conf = (
        None
        if (img_unavailable and norm_suite == "deepfake")
        else max(80, text_res["confidence"] if text_res and norm_suite != "deepfake" else round(max(76.0, abs(local_fused - 50) * 1.8)))
    )
    fused_score, conf, explanation, factors, summary, live_payload = fuse_with_live_verification(
        local_score=local_fused,
        local_explanation=local_explanation,
        local_confidence=base_conf,
        evidence_factors=evidence_factors,
        model_summary=base_summary,
        live_res=live_res,
        media_score=effective_media_score,
        has_strong_local_cues=bool(text_res and len(text_res["highlightedPhrases"]) >= 2),
    )
    summary["inferenceMs"] = round((time.perf_counter() - t0) * 1000)
    reported_img_score = (
        img_score
        if effective_media_score is not None or img_score is None
        else min(img_score, 26)
    )
    mod_scores = {
        "text": text_score,
        "image": reported_img_score,
        "audio": None,
        "video": None,
    }
    forensics_payload = {
        "elaPreviewUrl": img_meta.get("elaPreviewUrl"),
        "faceOverlayUrl": img_meta.get("faceOverlayUrl"),
        "facesDetected": img_meta.get("facesDetected", 0),
        "elaHotspotRatio": img_meta.get("hotspotRatio"),
        "laplacianVariance": img_meta.get("laplacianVariance"),
        "deepfakeVitProb": img_meta.get("deepfakeVitProb"),
        "ocrText": ocr_text,
        "hasCameraExif": img_meta.get("hasCameraExif", False),
        "cameraLabel": img_meta.get("cameraLabel"),
        "aiGeneratorTags": img_meta.get("aiGeneratorTags", []),
        "perModelScores": img_meta.get("perModelScores", {}),
        "fftSpectralSlope": img_meta.get("fftSpectralSlope"),
        "rgbNoiseCorr": img_meta.get("rgbNoiseCorr"),
        "neuralModelAvailable": img_meta.get("neuralModelAvailable", False),
        "neuralStatus": img_meta.get("neuralStatus", "unavailable"),
        "neuralUnavailableInconclusive": img_unavailable and norm_suite == "deepfake",
        "unavailableReason": img_meta.get("unavailableReason"),
    }
    human_proofs = build_human_proofs(
        modality="image",
        suite=norm_suite,
        risk_score=fused_score,
        explanation=explanation,
        forensics=forensics_payload,
        live_verification=live_payload,
        highlighted_phrases=text_res["highlightedPhrases"] if text_res else [],
        modality_scores=mod_scores,
    )

    return localize_result_xai({
        "id": f"chk_{uuid.uuid4().hex[:10]}",
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "suite": norm_suite,
        "modality": "image",
        "inputPreview": (combined_text or img_name)[:120],
        "originalText": display_text,
        "riskScore": fused_score,
        "reliabilityScore": 100 - fused_score,
        "riskLevel": risk_level_from_score(fused_score),
        "confidence": conf,
        "language": text_res["language"] if text_res else "English",
        "highlightedPhrases": text_res["highlightedPhrases"] if text_res else [],
        "matchedFactCheck": text_res["matchedFactCheck"] if text_res else None,
        "modalityScores": mod_scores,
        "explanation": explanation,
        "humanProofs": human_proofs,
        "fileName": file.filename if file else None,
        "forensics": forensics_payload,
        "evidenceFactors": factors,
        "tokenAttributions": text_res["tokenAttributions"] if text_res else [],
        "liveVerification": live_payload,
        "modelSummary": summary,
    }, req_lang)


@app.post("/api/v1/analyze/audio")
async def analyze_audio(
    file: Optional[UploadFile] = File(default=None),
    caption: str = Form(default=""),
    suite: str = Form(default="fake_audio"),
    uiLanguage: str = Form(default="en"),
) -> dict:
    if file is None and not caption.strip():
        raise HTTPException(status_code=400, detail="Provide an audio file or transcript.")
    if len(caption) > MAX_TEXT_CHARS:
        raise HTTPException(status_code=413, detail=f"Transcript/caption exceeds {MAX_TEXT_CHARS} characters.")

    norm_suite = _normalize_suite(suite, "fake_audio")
    t0 = time.perf_counter()
    use_asr = os.environ.get("SATYACHECK_OFFLINE_EVAL") != "1"
    audio_meta: dict = {
        "audioScore": None,
        "spectralFlatness": 0.25,
        "zcrStd": 0.08,
        "transcript": "",
        "evidenceFactors": [],
        "modelsUsed": [],
    }
    if file is not None:
        raw = await _read_bounded_upload(file, MAX_AUDIO_BYTES, "Audio upload")
        _validate_upload_magic(raw, "audio")
        ext = _safe_ext(file.filename, ".wav")
        audio_meta = await asyncio.to_thread(analyze_audio_bytes, raw, suffix=ext, transcribe=use_asr)

    whisper_text = str(audio_meta.get("transcript") or "").strip()
    user_caption = caption.strip()
    combined_text = "\n".join(filter(None, [whisper_text, user_caption])).strip()

    text_res = await asyncio.to_thread(get_text_engine().predict, combined_text) if combined_text else None
    audio_score = audio_meta.get("audioScore")
    text_score = text_res["riskScore"] if text_res else None

    if norm_suite == "fake_audio" and audio_score is not None:
        local_fused = audio_score
    elif audio_score is not None and text_score is not None:
        local_fused = round(max(audio_score, text_score) * 0.65 + min(audio_score, text_score) * 0.35)
    elif audio_score is not None:
        local_fused = audio_score
    else:
        local_fused = text_score or 25

    evidence_factors = list(audio_meta.get("evidenceFactors", []))
    if text_res:
        evidence_factors.append(
            build_evidence_factor(
                factor_id="aud-transcript-nlp",
                name="Groq Whisper Transcript & Context NLP" if whisper_text else "Supplied Caption Classifier",
                category="linguistic",
                score=text_res["riskScore"],
                weight=0.35,
                raw_value=f"{text_res['riskScore']}% ({text_res['language']})",
                detail=text_res["explanation"],
            )
        )

    wav2vec_note = (
        f"AudioSpoofNet + Wav2Vec2-LA predicted {round(audio_meta['deepfakeWav2VecProb'] * 100, 1)}% synthetic voice risk; "
        if audio_meta.get("deepfakeWav2VecProb") is not None
        else (
            f"AudioLFCCNet (88-dim LFCC ResidualMLP + LR) predicted {round(audio_meta['audioLfccProb'] * 100, 1)}% synthetic voice risk; "
            if audio_meta.get("audioLfccProb") is not None
            else (
                "[Neural Audio Detector Unavailable — Inconclusive] "
                if audio_meta.get("neuralUnavailableInconclusive")
                else ""
            )
        )
    )
    local_explanation = (
        f"{wav2vec_note}Spectral flatness = {audio_meta.get('spectralFlatness')}, ZCR jitter = {audio_meta.get('zcrStd')} "
        f"({audio_meta.get('audioDurationSec', 0.0)}s analyzed)."
        + (f" Spoken transcript ({text_res['language']}) checked separately ({text_res['riskScore']}% claim risk)." if text_res else "")
    )
    audio_name = file.filename if file and file.filename else "Audio clip"
    display_text = combined_text or f"[Acoustic deepfake inspection on {audio_name} — no intelligible speech transcript]"

    has_w2v_nn = audio_meta.get("deepfakeWav2VecProb") is not None
    has_lfcc_nn = audio_meta.get("audioLfccProb") is not None
    has_aud_nn = has_w2v_nn or has_lfcc_nn
    aud_unavailable = bool(audio_meta.get("neuralUnavailableInconclusive"))
    aud_core_label = (
        "PyTorch AudioSpoofNet + Wav2Vec2-LA"
        if has_w2v_nn
        else ("PyTorch AudioLFCCNet (88-dim LFCC ResidualMLP + LR)" if has_lfcc_nn else "Acoustic LFCC DSP (Neural Unavailable)")
    )
    base_summary = {
        "primaryEngine": f"{aud_core_label} + Groq Whisper ASR" if whisper_text else aud_core_label,
        "secondaryModels": list(audio_meta.get("modelsUsed", [])) + (["PyTorch ResidualMLP Transcript Check"] if text_res else []),
        "fusionFormula": (
            (f"{aud_core_label} + LFCC/ZCR Voice Clone Calibration" if has_aud_nn else "Acoustic LFCC + ZCR DSP (Neural Unavailable)")
            if norm_suite == "fake_audio"
            else (f"65% Max(Audio, Transcript) + 35% Min(Audio, Transcript)" if text_res else f"{aud_core_label} + LFCC/ZCR DSP")
        ),
        "neuralModelAvailable": has_aud_nn,
        "neuralStatus": audio_meta.get("neuralStatus", "unavailable"),
        "neuralUnavailableInconclusive": aud_unavailable,
        "unavailableReason": audio_meta.get("unavailableReason"),
        "inferenceMs": audio_meta.get("inferenceMs", 0),
    }

    req_lang = (uiLanguage or "en").strip().lower()
    # In Fake Audio detection suite with genuine audio bytes, preserve acoustic spoof score without overriding natural speech talking about news
    live_res = (
        await asyncio.to_thread(
            verify_with_groq_and_live_news,
            claim_text=combined_text,
            modality="audio",
            language=text_res["language"] if text_res else "English",
            local_risk_score=local_fused,
            forensics_context=(
                f"Acoustic deepfake risk={audio_score}%, neural prob={audio_meta.get('deepfakeWav2VecProb') or audio_meta.get('audioLfccProb')}, "
                f"duration={audio_meta.get('audioDurationSec')}s."
            ),
            ui_language=req_lang,
        )
        if combined_text and (norm_suite != "fake_audio" or audio_score is None)
        else None
    )

    base_conf = 38 if aud_unavailable else max(80, round(max(78.0, abs(local_fused - 50) * 1.85)))
    fused_score, conf, explanation, factors, summary, live_payload = fuse_with_live_verification(
        local_score=local_fused,
        local_explanation=local_explanation,
        local_confidence=base_conf,
        evidence_factors=evidence_factors,
        model_summary=base_summary,
        live_res=live_res,
        media_score=audio_score,
        has_strong_local_cues=bool(text_res and len(text_res["highlightedPhrases"]) >= 2),
    )
    summary["inferenceMs"] = round((time.perf_counter() - t0) * 1000)
    mod_scores = {
        "text": text_score,
        "image": None,
        "audio": audio_score,
        "video": None,
    }
    forensics_payload = {
        "audioWav2VecProb": audio_meta.get("deepfakeWav2VecProb"),
        "audioLfccProb": audio_meta.get("audioLfccProb"),
        "spectralFlatness": audio_meta.get("spectralFlatness"),
        "zcrStd": audio_meta.get("zcrStd"),
        "audioDurationSec": audio_meta.get("audioDurationSec"),
        "audioTranscript": whisper_text,
        "neuralModelAvailable": has_aud_nn,
        "neuralStatus": audio_meta.get("neuralStatus", "unavailable"),
        "neuralUnavailableInconclusive": aud_unavailable,
        "unavailableReason": audio_meta.get("unavailableReason"),
    }
    human_proofs = build_human_proofs(
        modality="audio",
        suite=norm_suite,
        risk_score=fused_score,
        explanation=explanation,
        forensics=forensics_payload,
        live_verification=live_payload,
        highlighted_phrases=text_res["highlightedPhrases"] if text_res else [],
        modality_scores=mod_scores,
    )

    return localize_result_xai({
        "id": f"chk_{uuid.uuid4().hex[:10]}",
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "suite": norm_suite,
        "modality": "audio",
        "inputPreview": (combined_text or audio_name)[:120],
        "originalText": display_text,
        "riskScore": fused_score,
        "reliabilityScore": 100 - fused_score,
        "riskLevel": risk_level_from_score(fused_score),
        "confidence": conf,
        "language": text_res["language"] if text_res else "English",
        "highlightedPhrases": text_res["highlightedPhrases"] if text_res else [],
        "matchedFactCheck": text_res["matchedFactCheck"] if text_res else None,
        "modalityScores": mod_scores,
        "explanation": explanation,
        "humanProofs": human_proofs,
        "fileName": file.filename if file else None,
        "forensics": forensics_payload,
        "evidenceFactors": factors,
        "tokenAttributions": text_res["tokenAttributions"] if text_res else [],
        "liveVerification": live_payload,
        "modelSummary": summary,
    }, req_lang)


@app.post("/api/v1/analyze/video")
async def analyze_video(
    file: Optional[UploadFile] = File(default=None),
    caption: str = Form(default=""),
    suite: str = Form(default="deepfake"),
    uiLanguage: str = Form(default="en"),
) -> dict:
    if file is None and not caption.strip():
        raise HTTPException(status_code=400, detail="Provide a video file or caption.")
    if len(caption) > MAX_TEXT_CHARS:
        raise HTTPException(status_code=413, detail=f"Caption exceeds {MAX_TEXT_CHARS} characters.")

    norm_suite = _normalize_suite(suite, "deepfake")
    t0 = time.perf_counter()
    use_asr = os.environ.get("SATYACHECK_OFFLINE_EVAL") != "1"
    extract_ocr = norm_suite == "verify_news"
    vid_meta: dict = {
        "videoScore": None,
        "audioScore": None,
        "audioTrackPresent": False,
        "transcript": "",
        "ocrText": "",
        "facesDetected": 0,
        "videoFramesSampled": 0,
        "temporalFlicker": 0.0,
        "sharpnessRatio": 1.0,
        "deepfakeVitProb": None,
        "faceOverlayUrl": None,
        "evidenceFactors": [],
        "modelsUsed": [],
    }
    if file is not None:
        raw = await _read_bounded_upload(file, MAX_VIDEO_BYTES, "Video upload")
        _validate_upload_magic(raw, "video")
        ext = _safe_ext(file.filename, ".mp4")
        vid_meta = await asyncio.to_thread(
            analyze_video_bytes,
            raw,
            suffix=ext,
            transcribe=use_asr,
            extract_ocr=extract_ocr,
        )

    video_transcript = str(vid_meta.get("transcript") or "").strip()
    video_ocr = str(vid_meta.get("ocrText") or "").strip()
    user_caption = caption.strip()
    combined_text = "\n".join(filter(None, [video_ocr, video_transcript, user_caption])).strip()
    live_claim_text = "\n".join(
        filter(
            None,
            [
                f"On-screen news text: {video_ocr}" if video_ocr else "",
                f"Spoken audio: {video_transcript}" if video_transcript else "",
                f"Caption: {user_caption}" if user_caption else "",
            ],
        )
    ).strip()

    text_res = await asyncio.to_thread(get_text_engine().predict, combined_text) if combined_text else None
    vid_score = vid_meta.get("videoScore")
    aud_score = vid_meta.get("audioScore")
    text_score = text_res["riskScore"] if text_res else None
    has_video_tamper = (
        (vid_meta.get("temporalFlicker") or 0) >= 12.0
        or (vid_meta.get("sharpnessRatio") if vid_meta.get("sharpnessRatio") is not None else 1.0) < 0.32
        or (isinstance(aud_score, int) and aud_score >= 65)
    )

    if norm_suite == "deepfake" and vid_score is not None:
        local_fused = vid_score
        dominant_media_score = max([s for s in (vid_score, aud_score) if isinstance(s, int)], default=None)
    elif norm_suite == "verify_news" and text_score is not None and (video_ocr or video_transcript) and not has_video_tamper:
        # Broadcast chyrons & lower-third banners overlay natural footage; evaluate extracted news claim text cleanly
        local_fused = text_score
        dominant_media_score = aud_score if (isinstance(aud_score, int) and aud_score >= 65) else None
    elif vid_score is not None and text_score is not None:
        local_fused = round(max(vid_score, text_score) * 0.65 + min(vid_score, text_score) * 0.35)
        dominant_media_score = max([s for s in (vid_score, aud_score) if isinstance(s, int)], default=None)
    elif vid_score is not None:
        local_fused = vid_score
        dominant_media_score = max([s for s in (vid_score, aud_score) if isinstance(s, int)], default=None)
    else:
        local_fused = text_score or 25
        dominant_media_score = None

    evidence_factors = list(vid_meta.get("evidenceFactors", []))
    if text_res:
        evidence_factors.append(
            build_evidence_factor(
                factor_id="vid-caption-nlp",
                name="News Ticker OCR, Audio & Claim NLP" if (video_ocr or video_transcript) else "Accompanying Caption Classifier",
                category="ocr" if video_ocr else "linguistic",
                score=text_res["riskScore"],
                weight=0.35,
                raw_value=f"{text_res['riskScore']}% ({text_res['language']})",
                detail=text_res["explanation"],
            )
        )

    vit_note = (
        f"Deepfake frame classifier scored {round(vid_meta['deepfakeVitProb'] * 100, 1)}% manipulation probability; "
        if vid_meta.get("deepfakeVitProb") is not None
        else ""
    )
    local_explanation = (
        f"{vit_note}Sampled {vid_meta.get('videoFramesSampled', 0)} keyframes ({vid_meta.get('facesDetected', 0)} face detections, "
        f"temporal flicker {vid_meta.get('temporalFlicker', 0.0)}, sharpness ratio {vid_meta.get('sharpnessRatio', 1.0)}x)."
        + (f" Extracted audio track scored {vid_meta['audioScore']}%." if vid_meta.get("audioScore") is not None else " No embedded audio track detected.")
        + (f" On-screen OCR ({len(video_ocr)} chars)." if video_ocr else "")
        + (f" Spoken/caption claim ({text_res['language']}) scored {text_res['riskScore']}%." if text_res else "")
    )
    video_name = file.filename if file and file.filename else "Video clip"
    display_text = combined_text or f"[Multimodal video inspection on {video_name} — no spoken transcript or screen text]"

    has_vid_nn = vid_meta.get("deepfakeVitProb") is not None
    vid_unavailable = bool(vid_meta.get("neuralUnavailableInconclusive"))
    base_summary = {
        "primaryEngine": (
            "News Video OCR + Groq Whisper ASR + Live News + Deepfake Check"
            if norm_suite == "verify_news"
            else (
                "Deepfake Vision Net + Temporal Flicker + Audio Forensics"
                if has_vid_nn
                else "OpenCV Temporal Flicker + Haar Face Mesh + Audio Forensics (Vision Neural Unavailable)"
            )
        ),
        "secondaryModels": list(vid_meta.get("modelsUsed", [])) + (["PyTorch ResidualMLP Claim Check"] if text_res else []),
        "fusionFormula": (
            ("Keyframe Deepfake + Temporal Disparity + Audio Track Calibration" if has_vid_nn else "Neural Vision Unavailable — Temporal Disparity + Sharpness Ratio + Audio Track")
            if norm_suite == "deepfake"
            else ("65% Max(Video+Audio, OCR+Speech+Text) + 35% Min" if text_res else "Vision + Temporal Disparity + Audio Track")
        ),
        "neuralModelAvailable": has_vid_nn or bool(text_res and norm_suite == "verify_news" and not has_video_tamper),
        "neuralStatus": vid_meta.get("neuralStatus", "unavailable"),
        "neuralUnavailableInconclusive": vid_unavailable and norm_suite == "deepfake",
        "unavailableReason": vid_meta.get("unavailableReason"),
        "inferenceMs": vid_meta.get("inferenceMs", 0),
    }

    vid_forensics_ctx = (
        f"Video deepfake score={vid_score}%, vision deepfake prob={vid_meta.get('deepfakeVitProb')}, "
        f"extracted audio track spoof score={aud_score}%."
        if (has_video_tamper or not (video_ocr or video_transcript))
        else f"News broadcast video with EasyOCR + Whisper ASR; natural audio track risk={aud_score}%, temporal flicker={vid_meta.get('temporalFlicker')}."
    )
    req_lang = (uiLanguage or "en").strip().lower()
    live_res = (
        await asyncio.to_thread(
            verify_with_groq_and_live_news,
            claim_text=live_claim_text or combined_text,
            modality="video",
            language=text_res["language"] if text_res else "English",
            local_risk_score=local_fused,
            forensics_context=vid_forensics_ctx,
            ui_language=req_lang,
        )
        if combined_text and norm_suite == "verify_news"
        else None
    )

    base_conf = (
        38
        if (vid_unavailable and norm_suite == "deepfake")
        else max(80, text_res["confidence"] if text_res and norm_suite == "verify_news" else round(max(78.0, abs(local_fused - 50) * 1.8)))
    )
    fused_score, conf, explanation, factors, summary, live_payload = fuse_with_live_verification(
        local_score=local_fused,
        local_explanation=local_explanation,
        local_confidence=base_conf,
        evidence_factors=evidence_factors,
        model_summary=base_summary,
        live_res=live_res,
        media_score=dominant_media_score,
        has_strong_local_cues=bool(text_res and len(text_res["highlightedPhrases"]) >= 2),
    )
    summary["inferenceMs"] = round((time.perf_counter() - t0) * 1000)
    reported_vid_score = (
        vid_score
        if (norm_suite == "deepfake" or has_video_tamper or not (video_ocr or video_transcript) or vid_score is None)
        else min(vid_score, 26)
    )
    mod_scores = {
        "text": text_score,
        "image": None,
        "audio": aud_score,
        "video": reported_vid_score,
    }
    forensics_payload = {
        "elaPreviewUrl": vid_meta.get("elaPreviewUrl"),
        "faceOverlayUrl": vid_meta.get("faceOverlayUrl"),
        "facesDetected": vid_meta.get("facesDetected", 0),
        "temporalFlicker": vid_meta.get("temporalFlicker"),
        "sharpnessRatio": vid_meta.get("sharpnessRatio"),
        "deepfakeVitProb": vid_meta.get("deepfakeVitProb"),
        "perModelScores": vid_meta.get("perModelScores", {}),
        "audioTrackPresent": vid_meta.get("audioTrackPresent"),
        "videoFramesSampled": vid_meta.get("videoFramesSampled"),
        "ocrText": video_ocr,
        "audioTranscript": video_transcript,
        "neuralModelAvailable": vid_meta.get("neuralModelAvailable", False),
        "neuralStatus": vid_meta.get("neuralStatus", "unavailable"),
        "neuralUnavailableInconclusive": vid_unavailable and norm_suite == "deepfake",
        "unavailableReason": vid_meta.get("unavailableReason"),
    }
    human_proofs = build_human_proofs(
        modality="video",
        suite=norm_suite,
        risk_score=fused_score,
        explanation=explanation,
        forensics=forensics_payload,
        live_verification=live_payload,
        highlighted_phrases=text_res["highlightedPhrases"] if text_res else [],
        modality_scores=mod_scores,
    )

    return localize_result_xai({
        "id": f"chk_{uuid.uuid4().hex[:10]}",
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "suite": norm_suite,
        "modality": "video",
        "inputPreview": (combined_text or video_name)[:120],
        "originalText": display_text,
        "riskScore": fused_score,
        "reliabilityScore": 100 - fused_score,
        "riskLevel": risk_level_from_score(fused_score),
        "confidence": conf,
        "language": text_res["language"] if text_res else "English",
        "highlightedPhrases": text_res["highlightedPhrases"] if text_res else [],
        "matchedFactCheck": text_res["matchedFactCheck"] if text_res else None,
        "modalityScores": mod_scores,
        "explanation": explanation,
        "humanProofs": human_proofs,
        "fileName": file.filename if file else None,
        "forensics": forensics_payload,
        "evidenceFactors": factors,
        "tokenAttributions": text_res["tokenAttributions"] if text_res else [],
        "liveVerification": live_payload,
        "modelSummary": summary,
    }, req_lang)
