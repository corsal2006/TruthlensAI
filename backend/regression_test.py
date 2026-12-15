"""
Reproducible End-to-End Multimodal Regression Test Suite for TruthLens AI.

Supports:
  1. Local in-process verification against FastAPI app (default when `--base-url` is omitted).
  2. Remote verification against Docker / Cloud Run URL (`--base-url http://...` or `https://...`).
  3. Baseline creation (`--output ...`) and strict parity comparison (`--baseline ...`), verifying:
     - Clean UTF-8 Hindi, Marathi, and English strings (zero mojibake)
     - Portable project-relative fixtures + optional `--fixtures-dir` / `TRUTHLENS_REGRESSION_FIXTURES_DIR`
     - Missing datasets/fixtures & skipped cases reported explicitly (`INCOMPLETE` status on missing coverage)
     - Real false positives (`expected=0`, `prediction=1` / `real_flagged`) reported explicitly
     - Full model availability, `neuralStatus`, engine selection, warning lists, and fallback substitutions
     - Exact decimal/float risk score comparisons (no integer truncation)
     - Video audio-track extraction, OCR execution, and ground-truth vs explainer label separation
"""

from __future__ import annotations

import argparse
import io
import json
import mimetypes
import os
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from typing import Any

# Force UTF-8 console output on Windows/Linux so Hindi/Marathi Devanagari text never mojibakes
for _stream in (sys.stdout, sys.stderr):
    if hasattr(_stream, "reconfigure"):
        try:
            _stream.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

RAW_DIR = ROOT / "backend" / "data" / "raw"
REAL_PHOTO_DIR = RAW_DIR / "real_photo_eval"
AUDIO_EVAL_DIR = RAW_DIR / "audio_eval"
PUBLIC_DIR = ROOT / "public"
DEFAULT_FIXTURES_ENV = "TRUTHLENS_REGRESSION_FIXTURES_DIR"

AUDIO_MIME_BY_EXT: dict[str, str] = {
    ".flac": "audio/flac",
    ".wav": "audio/wav",
    ".mp3": "audio/mpeg",
    ".ogg": "audio/ogg",
    ".m4a": "audio/mp4",
    ".webm": "audio/webm",
    ".aac": "audio/aac",
    ".opus": "audio/opus",
}

IMAGE_MIME_BY_EXT: dict[str, str] = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".bmp": "image/bmp",
}

EXPECTED_FULL_HEALTH_FLAGS: tuple[str, ...] = (
    "textNeural",
    "linkNeural",
)
EXPECTED_FULL_MEDIA_FLAGS: tuple[str, ...] = (
    "imageDeepfakeNetAvailable",
    "imageLiteNetAvailable",
    "wav2vecAudioAvailable",
    "audioLfccNetAvailable",
)
FALLBACK_NEURAL_STATUSES: set[str] = {
    "mobilenetv3_dual_crop_spectral",
    "audio_lfcc_net",
    "vit_fallback",
    "unavailable",
}


def _detect_mime(path: Path, kind: str) -> str:
    ext = path.suffix.lower()
    if kind == "audio" and ext in AUDIO_MIME_BY_EXT:
        return AUDIO_MIME_BY_EXT[ext]
    if kind == "image" and ext in IMAGE_MIME_BY_EXT:
        return IMAGE_MIME_BY_EXT[ext]
    if kind == "video" and ext == ".mp4":
        return "video/mp4"
    guessed, _ = mimetypes.guess_type(path.name)
    return guessed or "application/octet-stream"


def _find_ffmpeg_binary() -> str | None:
    found = shutil.which("ffmpeg")
    if found:
        return found
    win_default = Path("C:/ffmpeg/bin/ffmpeg.exe")
    return str(win_default) if win_default.is_file() else None


def _make_legible_news_card_jpeg() -> bytes:
    """Create a deterministic English scam-forward graphic for OCR + NLP verification."""
    img = Image.new("RGB", (920, 380), (244, 246, 250))
    draw = ImageDraw.Draw(img)
    draw.rectangle([0, 0, 920, 64], fill=(18, 36, 78))
    font_paths = (
        "C:/Windows/Fonts/arialbd.ttf",
        "C:/Windows/Fonts/arial.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    )
    font_hdr: Any = ImageFont.load_default()
    font_body: Any = ImageFont.load_default()
    for fp in font_paths:
        if os.path.exists(fp):
            font_hdr = ImageFont.truetype(fp, 24)
            font_body = ImageFont.truetype(fp, 30)
            break
    draw.text((24, 18), "VIRAL FORWARD BULLETIN", fill=(255, 255, 255), font=font_hdr)
    draw.text(
        (28, 108),
        "BREAKING: Govt giving free 5G recharge worth Rs 5000!",
        fill=(15, 23, 42),
        font=font_body,
    )
    draw.text(
        (28, 168),
        "Click link before midnight and forward to 10 groups!",
        fill=(15, 23, 42),
        font=font_body,
    )
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=92)
    return buf.getvalue()


def _build_muxed_video_bytes(image_path: Path, audio_path: Path, *, deepfake_flicker: bool) -> bytes | None:
    """
    Deterministically synthesize a ground-truth MP4 video by combining an existing still image
    with a genuine labeled audio clip (`ffmpeg` muxed with `-c:v copy -c:a aac`).
    """
    ffmpeg_bin = _find_ffmpeg_binary()
    if not ffmpeg_bin or not image_path.is_file() or not audio_path.is_file():
        return None

    bgr_orig = cv2.imread(str(image_path))
    if bgr_orig is None:
        return None
    w, h = 480, 320
    bgr_base = cv2.resize(bgr_orig, (w, h), interpolation=cv2.INTER_AREA)

    with tempfile.TemporaryDirectory() as td:
        td_p = Path(td)
        silent_mp4 = td_p / "silent.mp4"
        muxed_mp4 = td_p / "muxed.mp4"

        fourcc = cv2.VideoWriter_fourcc(*"mp4v")
        writer = cv2.VideoWriter(str(silent_mp4), fourcc, 8.0, (w, h))
        try:
            for i in range(12):
                frame = bgr_base.copy()
                if deepfake_flicker:
                    shift = 34 if i % 2 == 0 else -32
                    roi = frame[h // 5 : 4 * h // 5, w // 4 : 3 * w // 4].astype(np.int16) + shift
                    frame[h // 5 : 4 * h // 5, w // 4 : 3 * w // 4] = np.clip(roi, 0, 255).astype(np.uint8)
                else:
                    mat = np.float32([[1.0, 0.0, (i % 4) * 0.4], [0.0, 1.0, 0.0]])
                    frame = cv2.warpAffine(frame, mat, (w, h), borderMode=cv2.BORDER_REFLECT)
                writer.write(frame)
        finally:
            writer.release()

        proc = subprocess.run(
            [
                ffmpeg_bin,
                "-y",
                "-i",
                str(silent_mp4),
                "-i",
                str(audio_path),
                "-t",
                "1.5",
                "-c:v",
                "copy",
                "-c:a",
                "aac",
                "-shortest",
                str(muxed_mp4),
            ],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            timeout=20,
            check=False,
        )
        if proc.returncode != 0 or not muxed_mp4.is_file() or muxed_mp4.stat().st_size < 1024:
            return None
        return muxed_mp4.read_bytes()


def _load_extra_fixtures(
    fixtures_dir: Path,
    missing_fixtures: list[dict[str, Any]],
    skipped_cases: list[dict[str, Any]],
) -> dict[str, list[dict[str, Any]]]:
    extra: dict[str, list[dict[str, Any]]] = {"image": [], "audio": [], "video": []}
    if not fixtures_dir.exists() or not fixtures_dir.is_dir():
        missing_fixtures.append(
            {
                "modality": "all",
                "id": "custom_fixtures_dir",
                "path": str(fixtures_dir),
                "required": True,
                "reason": "Configured --fixtures-dir / TRUTHLENS_REGRESSION_FIXTURES_DIR does not exist.",
            }
        )
        return extra

    manifest_path = fixtures_dir / "manifest.json"
    if manifest_path.is_file():
        data = json.loads(manifest_path.read_text(encoding="utf-8"))
        for mod in ("image", "audio", "video"):
            for item in data.get(mod, []):
                fp = fixtures_dir / item["file"]
                if not fp.is_file():
                    reason = f"Manifest fixture missing: {fp}"
                    missing_fixtures.append(
                        {"modality": mod, "id": item["file"], "path": str(fp), "required": True, "reason": reason}
                    )
                    skipped_cases.append({"modality": mod, "id": item["file"], "path": str(fp), "reason": reason})
                    continue
                entry: dict[str, Any] = {
                    "id": item.get("id") or fp.name,
                    "path": fp,
                    "expected": item.get("label"),
                    "suite": item.get("suite") or ("deepfake" if mod != "audio" else "fake_audio"),
                    "group": item.get("group") or "extra_fixture",
                    "expectAudioTrack": item.get("expectAudioTrack", mod == "video"),
                    "expectOcr": item.get("expectOcr", False),
                }
                extra[mod].append(entry)
        return extra

    # Fallback portable convention: <fixtures_dir>/{images|real,fake}
    img_root = fixtures_dir / "images"
    if img_root.is_dir():
        for lbl_dir, lbl in (("real", 0), ("fake", 1)):
            sub = img_root / lbl_dir
            if sub.is_dir():
                for fp in sorted(sub.iterdir()):
                    if fp.is_file() and fp.suffix.lower() in IMAGE_MIME_BY_EXT:
                        extra["image"].append(
                            {
                                "id": f"{lbl_dir}/{fp.name}",
                                "group": f"custom_fixtures_{lbl_dir}",
                                "suite": "deepfake",
                                "path": fp,
                                "expected": lbl,
                            }
                        )
    return extra


def _gather_test_cases(
    fixtures_dir: Path | None = None,
) -> tuple[dict[str, list[dict[str, Any]]], list[dict[str, Any]], list[dict[str, Any]]]:
    missing_fixtures: list[dict[str, Any]] = []
    skipped_cases: list[dict[str, Any]] = []

    text_cases = [
        {
            "id": "real_rbi_hike",
            "text": "Reserve Bank of India hiked the repo rate by 50 basis points to 6 percent to curb inflation.",
            "expected": 0,
        },
        {
            "id": "real_imd_bulletin",
            "text": "India Meteorological Department advises checking mausam.imd.gov.in for official weather bulletins.",
            "expected": 0,
        },
        {
            "id": "real_hindi_rail",
            "text": "भारतीय रेलवे ने यात्रियों के लिए नियमित ट्रेन समय-सारिणी आधिकारिक पोर्टल पर जारी की।",
            "expected": 0,
        },
        {
            "id": "real_marathi_board",
            "text": "महाराष्ट्र राज्य शिक्षण मंडळाचा बारावीचा निकाल अधिकृत संकेतस्थळावर जाहीर करण्यात आला आहे.",
            "expected": 0,
        },
        {
            "id": "fake_5g_hindi",
            "text": "ब्रेकिंग न्यूज़! भारत सरकार सभी को 3 महीने का मुफ्त 5G रिचार्ज दे रही है। आज रात 12 बजे से पहले लिंक खोलें और 10 लोगों को फॉरवर्ड करें!",
            "expected": 1,
        },
        {
            "id": "fake_marathi_kyc",
            "text": "तात्काळ सावधान! आज रात्री १२ वाजेपूर्वी तुमचे बँक केवायसी अपडेट करा अन्यथा खाते बंद होईल. लगेच शेअर करा!",
            "expected": 1,
        },
    ]

    link_cases = [
        {"id": "real_pib", "url": "https://pib.gov.in/", "caption": "", "expected": 0},
        {"id": "real_rbi", "url": "https://www.rbi.org.in/", "caption": "", "expected": 0},
        {
            "id": "fake_sbi_top",
            "url": "http://sbi-kyc-update-urgent.top/verify-otp",
            "caption": "Update KYC OTP immediately",
            "expected": 1,
        },
        {
            "id": "fake_jio_xyz",
            "url": "http://free-5g-jio-recharge-offer.xyz/claim",
            "caption": "Free 5G recharge",
            "expected": 1,
        },
    ]

    image_cases: list[dict[str, Any]] = []
    if REAL_PHOTO_DIR.is_dir():
        real_jpgs = [p for p in sorted(REAL_PHOTO_DIR.iterdir()) if p.is_file() and p.suffix.lower() in IMAGE_MIME_BY_EXT]
        if not real_jpgs:
            reason = f"Directory exists but contains no supported image fixtures: {REAL_PHOTO_DIR}"
            missing_fixtures.append(
                {"modality": "image", "id": "real_photo_eval", "path": str(REAL_PHOTO_DIR), "required": True, "reason": reason}
            )
            skipped_cases.append({"modality": "image", "id": "real_photo_eval/*", "path": str(REAL_PHOTO_DIR), "reason": reason})
        else:
            for p in real_jpgs:
                image_cases.append(
                    {
                        "id": p.name,
                        "group": "real_flagged_regression",
                        "suite": "deepfake",
                        "path": p,
                        "expected": 0,
                    }
                )
    else:
        reason = f"Required real_flagged image regression dataset missing: {REAL_PHOTO_DIR}"
        missing_fixtures.append(
            {"modality": "image", "id": "real_photo_eval", "path": str(REAL_PHOTO_DIR), "required": True, "reason": reason}
        )
        skipped_cases.append({"modality": "image", "id": "real_photo_eval/*", "path": str(REAL_PHOTO_DIR), "reason": reason})

    anchor = PUBLIC_DIR / "images" / "deepfake-anchor.jpg"
    if anchor.is_file():
        image_cases.append(
            {
                "id": anchor.name,
                "group": "ai_deepfake",
                "suite": "deepfake",
                "path": anchor,
                "expected": 1,
            }
        )
    else:
        reason = f"Required AI image fixture missing: {anchor}"
        missing_fixtures.append(
            {"modality": "image", "id": "deepfake-anchor.jpg", "path": str(anchor), "required": True, "reason": reason}
        )
        skipped_cases.append({"modality": "image", "id": "deepfake-anchor.jpg", "path": str(anchor), "reason": reason})

    image_cases.append(
        {
            "id": "synthetic_ocr_scam_card.jpg",
            "group": "verify_news_ocr",
            "suite": "verify_news",
            "bytes": _make_legible_news_card_jpeg(),
            "mime": "image/jpeg",
            "expected": 1,
        }
    )

    audio_cases: list[dict[str, Any]] = []
    manifest_p = AUDIO_EVAL_DIR / "manifest.json"
    if manifest_p.is_file():
        manifest_rows = json.loads(manifest_p.read_text(encoding="utf-8"))
        for item in manifest_rows:
            fp = AUDIO_EVAL_DIR / item["file"]
            if fp.is_file():
                audio_cases.append(
                    {
                        "id": fp.name,
                        "path": fp,
                        "expected": int(item["label"]),
                    }
                )
            else:
                reason = f"Audio fixture listed in manifest.json not found: {fp}"
                missing_fixtures.append(
                    {"modality": "audio", "id": item["file"], "path": str(fp), "required": True, "reason": reason}
                )
                skipped_cases.append({"modality": "audio", "id": item["file"], "path": str(fp), "reason": reason})
    else:
        reason = f"Required audio evaluation manifest missing: {manifest_p}"
        missing_fixtures.append(
            {"modality": "audio", "id": "audio_eval/manifest.json", "path": str(manifest_p), "required": True, "reason": reason}
        )
        skipped_cases.append({"modality": "audio", "id": "audio_eval/*", "path": str(manifest_p), "reason": reason})

    video_cases: list[dict[str, Any]] = []
    # Explainer videos from public/videos/ have genuine audio tracks and text overlays,
    # but they are synthetic UI explainers rather than camera-vs-deepfake ground-truth samples (`expected=None`).
    for fname, suite_name, expect_ocr in (
        ("learn-deepfake-scam.mp4", "verify_news", True),
        ("learn-voice-clones.mp4", "deepfake", False),
    ):
        vp = PUBLIC_DIR / "videos" / fname
        if vp.is_file():
            video_cases.append(
                {
                    "id": f"{fname} ({suite_name})",
                    "path": vp,
                    "suite": suite_name,
                    "expected": None,
                    "labelBasis": "unlabeled_ui_explainer",
                    "expectAudioTrack": True,
                    "expectOcr": expect_ocr,
                }
            )
        else:
            reason = f"Required video fixture missing: {vp}"
            missing_fixtures.append(
                {"modality": "video", "id": fname, "path": str(vp), "required": True, "reason": reason}
            )
            skipped_cases.append({"modality": "video", "id": f"{fname} ({suite_name})", "path": str(vp), "reason": reason})

    # Ground-truth labeled video fixtures deterministically muxed from verified real/fake image + audio pairs
    real_vid_img = REAL_PHOTO_DIR / "real_Mumbai.jpg"
    real_vid_aud = AUDIO_EVAL_DIR / "real_0.flac"
    fake_vid_aud = AUDIO_EVAL_DIR / "fake_0.flac"

    real_mux_bytes = _build_muxed_video_bytes(real_vid_img, real_vid_aud, deepfake_flicker=False)
    if real_mux_bytes is not None:
        video_cases.append(
            {
                "id": "gt_real_mumbai_real_speech.mp4 (deepfake)",
                "filename": "gt_real_mumbai_real_speech.mp4",
                "bytes": real_mux_bytes,
                "mime": "video/mp4",
                "suite": "deepfake",
                "expected": 0,
                "labelBasis": "verified_real_photo_plus_real_human_audio",
                "expectAudioTrack": True,
                "expectOcr": False,
            }
        )
    else:
        reason = f"Could not construct labeled real video fixture (requires ffmpeg, {real_vid_img.name}, {real_vid_aud.name})."
        missing_fixtures.append(
            {"modality": "video", "id": "gt_real_mumbai_real_speech.mp4", "path": str(real_vid_img), "required": True, "reason": reason}
        )
        skipped_cases.append(
            {"modality": "video", "id": "gt_real_mumbai_real_speech.mp4 (deepfake)", "path": str(real_vid_img), "reason": reason}
        )

    fake_mux_bytes = _build_muxed_video_bytes(anchor, fake_vid_aud, deepfake_flicker=True)
    if fake_mux_bytes is not None:
        video_cases.append(
            {
                "id": "gt_ai_anchor_spoof_speech_flicker.mp4 (deepfake)",
                "filename": "gt_ai_anchor_spoof_speech_flicker.mp4",
                "bytes": fake_mux_bytes,
                "mime": "video/mp4",
                "suite": "deepfake",
                "expected": 1,
                "labelBasis": "verified_ai_image_plus_spoof_audio_plus_flicker",
                "expectAudioTrack": True,
                "expectOcr": False,
            }
        )
    else:
        reason = f"Could not construct labeled deepfake video fixture (requires ffmpeg, {anchor.name}, {fake_vid_aud.name})."
        missing_fixtures.append(
            {"modality": "video", "id": "gt_ai_anchor_spoof_speech_flicker.mp4", "path": str(anchor), "required": True, "reason": reason}
        )
        skipped_cases.append(
            {"modality": "video", "id": "gt_ai_anchor_spoof_speech_flicker.mp4 (deepfake)", "path": str(anchor), "reason": reason}
        )

    if fixtures_dir is not None:
        extra = _load_extra_fixtures(fixtures_dir, missing_fixtures, skipped_cases)
        image_cases.extend(extra["image"])
        audio_cases.extend(extra["audio"])
        video_cases.extend(extra["video"])

    cases = {
        "text": text_cases,
        "link": link_cases,
        "image": image_cases,
        "audio": audio_cases,
        "video": video_cases,
    }
    return cases, missing_fixtures, skipped_cases


def _collect_warnings(res: dict[str, Any]) -> list[str]:
    warns: list[str] = []
    ms = res.get("modelSummary") or {}
    if ms.get("neuralUnavailableInconclusive"):
        warns.append(f"neuralUnavailableInconclusive: {ms.get('unavailableReason') or 'inconclusive'}")
    elif ms.get("unavailableReason"):
        warns.append(str(ms["unavailableReason"]))
    status = ms.get("neuralStatus")
    if status in FALLBACK_NEURAL_STATUSES:
        warns.append(f"fallback_status={status}")
    return warns


def _extract_model_metadata(res: dict[str, Any]) -> dict[str, Any]:
    ms = res.get("modelSummary") or {}
    return {
        "primaryEngine": ms.get("primaryEngine"),
        "secondaryModels": list(ms.get("secondaryModels") or []),
        "neuralModelAvailable": ms.get("neuralModelAvailable"),
        "neuralUnavailableInconclusive": bool(ms.get("neuralUnavailableInconclusive", False)),
        "neuralStatus": ms.get("neuralStatus"),
    }


def _validate_response_payload(res: dict[str, Any], *, require_neural: bool = True) -> list[str]:
    errs: list[str] = []
    raw_score = res.get("riskScore")
    if not isinstance(raw_score, (int, float)):
        errs.append("Missing or non-numeric riskScore.")
    if not isinstance(res.get("evidenceFactors"), list) or not res["evidenceFactors"]:
        errs.append("Missing or empty evidenceFactors.")
    if not isinstance(res.get("humanProofs"), list) or not res["humanProofs"]:
        errs.append("Missing or empty humanProofs.")
    ms = res.get("modelSummary")
    if not isinstance(ms, dict) or not ms.get("primaryEngine"):
        errs.append("Missing modelSummary.primaryEngine.")
    if require_neural and isinstance(ms, dict):
        if ms.get("neuralModelAvailable") is False:
            errs.append(f"neuralModelAvailable=False ({ms.get('neuralStatus')})")
        if ms.get("neuralUnavailableInconclusive"):
            errs.append("neuralUnavailableInconclusive=True")
        if ms.get("neuralStatus") in FALLBACK_NEURAL_STATUSES:
            errs.append(f"Fallback/unavailable status used: {ms.get('neuralStatus')}")
    return errs


def run_suite(
    *,
    base_url: str | None,
    timeout_sec: float = 300.0,
    offline_eval: bool = True,
    fixtures_dir: Path | None = None,
) -> dict[str, Any]:
    if offline_eval and base_url is None:
        os.environ["SATYACHECK_OFFLINE_EVAL"] = "1"
    os.environ.setdefault("USE_TF", "0")
    os.environ.setdefault("USE_TORCH", "1")

    cases, missing_fixtures, skipped_cases = _gather_test_cases(fixtures_dir=fixtures_dir)
    report: dict[str, Any] = {
        "status": "PASSED",
        "statusReasons": [],
        "target": base_url or "local_inprocess",
        "offlineEvalEnv": os.environ.get("SATYACHECK_OFFLINE_EVAL"),
        "fixturesDir": str(fixtures_dir) if fixtures_dir else None,
        "health": {},
        "missingFixtures": missing_fixtures,
        "skippedCases": skipped_cases,
        "results": {"text": [], "link": [], "image": [], "audio": [], "video": []},
        "summary": {},
        "testCounts": {},
        "newlyFlaggedRealSamples": [],
    }

    if base_url:
        import httpx

        ctx: Any = httpx.Client(base_url=base_url.rstrip("/"), timeout=timeout_sec)
        client = ctx.__enter__()
    else:
        from fastapi.testclient import TestClient
        import backend.main as bm
        import backend.ml.media_forensics as mf

        ctx = TestClient(bm.app)
        client = ctx.__enter__()
        mf.warmup_media_models()

    failure_reasons: list[str] = []
    incomplete_reasons: list[str] = []

    try:
        r_health = client.get("/api/v1/health")
        r_health.raise_for_status()
        health_json = r_health.json()
        report["health"] = health_json

        for hflag in EXPECTED_FULL_HEALTH_FLAGS:
            if not health_json.get(hflag):
                failure_reasons.append(f"Health check reported {hflag}={health_json.get(hflag)}")
        h_models = health_json.get("models") or {}
        for mflag in EXPECTED_FULL_MEDIA_FLAGS:
            if not h_models.get(mflag):
                failure_reasons.append(f"Health models reported {mflag}={h_models.get(mflag)}")

        # 1. Text
        for tc in cases["text"]:
            t0 = time.perf_counter()
            r = client.post("/api/v1/analyze/text", json={"text": tc["text"], "suite": "verify_news"})
            r.raise_for_status()
            j = r.json()
            dur_ms = round((time.perf_counter() - t0) * 1000, 2)
            score = float(j["riskScore"])
            pred = 1 if score >= 50.0 else 0
            warns = _collect_warnings(j)
            val_errs = _validate_response_payload(j, require_neural=False)
            meta = _extract_model_metadata(j)
            if "Fallback" in str(meta.get("primaryEngine") or "") or "VotingClassifier" in str(meta.get("primaryEngine") or ""):
                warns.append(f"text_fallback_engine={meta['primaryEngine']}")
                val_errs.append(f"Text fell back to {meta['primaryEngine']}")
            elif "Lite" in str(meta.get("primaryEngine") or ""):
                warns.append(f"lite_text_engine={meta['primaryEngine']}")
                val_errs.append(f"Compact text_lite checkpoint used instead of full text_mlp: {meta['primaryEngine']}")

            report["results"]["text"].append(
                {
                    "id": tc["id"],
                    "expected": tc["expected"],
                    "prediction": pred,
                    "score": score,
                    "durationMs": dur_ms,
                    **meta,
                    "warnings": warns,
                    "validationErrors": val_errs,
                }
            )

        # 2. Links
        for lc in cases["link"]:
            t0 = time.perf_counter()
            r = client.post("/api/v1/analyze/link", json={"url": lc["url"], "caption": lc["caption"], "suite": "verify_news"})
            r.raise_for_status()
            j = r.json()
            dur_ms = round((time.perf_counter() - t0) * 1000, 2)
            score = float(j["riskScore"])
            pred = 1 if score >= 50.0 else 0
            warns = _collect_warnings(j)
            val_errs = _validate_response_payload(j, require_neural=False)
            meta = _extract_model_metadata(j)
            if "PhishingURLNet" not in str(meta.get("primaryEngine") or ""):
                warns.append(f"link_fallback_engine={meta.get('primaryEngine')}")
                val_errs.append(f"Link did not use PhishingURLNet: {meta.get('primaryEngine')}")

            report["results"]["link"].append(
                {
                    "id": lc["id"],
                    "expected": lc["expected"],
                    "prediction": pred,
                    "score": score,
                    "durationMs": dur_ms,
                    **meta,
                    "warnings": warns,
                    "validationErrors": val_errs,
                }
            )

        # 3. Images
        for ic in cases["image"]:
            if "bytes" in ic:
                raw = ic["bytes"]
                mime = ic.get("mime", "image/jpeg")
            else:
                raw = ic["path"].read_bytes()
                mime = _detect_mime(ic["path"], "image")
            t0 = time.perf_counter()
            r = client.post(
                "/api/v1/analyze/image",
                files={"file": (ic["id"], raw, mime)},
                data={"suite": ic["suite"]},
            )
            r.raise_for_status()
            j = r.json()
            dur_ms = round((time.perf_counter() - t0) * 1000, 2)
            score = float(j["riskScore"])
            pred = 1 if score >= 50.0 else 0
            forensics = j.get("forensics") or {}
            ocr_text = str(forensics.get("ocrText") or "")
            warns = _collect_warnings(j)
            val_errs = _validate_response_payload(j, require_neural=True)
            meta = _extract_model_metadata(j)
            if meta.get("neuralStatus") != "ensemble_4bb":
                val_errs.append(f"Expected full ensemble_4bb on image, got {meta.get('neuralStatus')}")
            if ic["suite"] == "verify_news" and len(ocr_text) < 12:
                warns.append("ocr_not_extracted")
                val_errs.append("Expected verify_news EasyOCR extraction failed/empty.")

            report["results"]["image"].append(
                {
                    "id": ic["id"],
                    "group": ic["group"],
                    "suite": ic["suite"],
                    "mime": mime,
                    "expected": ic["expected"],
                    "prediction": pred,
                    "score": score,
                    "deepfakeVitProb": forensics.get("deepfakeVitProb"),
                    "durationMs": dur_ms,
                    "ocrLen": len(ocr_text),
                    **meta,
                    "warnings": warns,
                    "validationErrors": val_errs,
                }
            )

        # 4. Audio
        for ac in cases["audio"]:
            mime = _detect_mime(ac["path"], "audio")
            t0 = time.perf_counter()
            r = client.post(
                "/api/v1/analyze/audio",
                files={"file": (ac["id"], ac["path"].read_bytes(), mime)},
                data={"suite": "fake_audio"},
            )
            r.raise_for_status()
            j = r.json()
            dur_ms = round((time.perf_counter() - t0) * 1000, 2)
            score = float(j["riskScore"])
            pred = 1 if score >= 50.0 else 0
            forensics = j.get("forensics") or {}
            warns = _collect_warnings(j)
            val_errs = _validate_response_payload(j, require_neural=True)
            meta = _extract_model_metadata(j)
            if meta.get("neuralStatus") != "wav2vec2_spoofnet":
                val_errs.append(f"Expected wav2vec2_spoofnet on audio, got {meta.get('neuralStatus')}")

            report["results"]["audio"].append(
                {
                    "id": ac["id"],
                    "mime": mime,
                    "expected": ac["expected"],
                    "prediction": pred,
                    "score": score,
                    "audioWav2VecProb": forensics.get("audioWav2VecProb"),
                    "audioLfccProb": forensics.get("audioLfccProb"),
                    "durationMs": dur_ms,
                    **meta,
                    "warnings": warns,
                    "validationErrors": val_errs,
                }
            )

        # 5. Video
        for vc in cases["video"]:
            if "bytes" in vc:
                raw = vc["bytes"]
                fname = vc["filename"]
                mime = vc.get("mime", "video/mp4")
            else:
                raw = vc["path"].read_bytes()
                fname = vc["path"].name
                mime = _detect_mime(vc["path"], "video")
            t0 = time.perf_counter()
            r = client.post(
                "/api/v1/analyze/video",
                files={"file": (fname, raw, mime)},
                data={"suite": vc["suite"]},
            )
            r.raise_for_status()
            j = r.json()
            dur_ms = round((time.perf_counter() - t0) * 1000, 2)
            score = float(j["riskScore"])
            pred = 1 if score >= 50.0 else 0
            mod_scores = j.get("modalityScores") or {}
            forensics = j.get("forensics") or {}
            ocr_text = str(forensics.get("ocrText") or "")
            aud_present = bool(forensics.get("audioTrackPresent"))
            aud_score = float(mod_scores["audio"]) if mod_scores.get("audio") is not None else None
            aud_extracted = aud_present and aud_score is not None
            vid_score = float(mod_scores["video"]) if mod_scores.get("video") is not None else None
            meta = _extract_model_metadata(j)
            ocr_ran_easyocr = any("EasyOCR" in m for m in meta["secondaryModels"])
            ffmpeg_audio_ran = any("FFmpeg" in m for m in meta["secondaryModels"])

            warns = _collect_warnings(j)
            val_errs = _validate_response_payload(j, require_neural=True)
            if meta.get("neuralStatus") != "ensemble_4bb":
                val_errs.append(f"Expected full ensemble_4bb on video, got {meta.get('neuralStatus')}")
            if vc.get("expectAudioTrack") and not aud_extracted:
                warns.append("video_audio_track_missing")
                val_errs.append("Expected embedded video audio track was not extracted.")
            if vc.get("expectOcr") and (not ocr_ran_easyocr or len(ocr_text) < 8):
                warns.append("video_ocr_missing_or_empty")
                val_errs.append("Expected video EasyOCR text extraction failed or returned empty.")

            report["results"]["video"].append(
                {
                    "id": vc["id"],
                    "suite": vc["suite"],
                    "mime": mime,
                    "expected": vc.get("expected"),
                    "labelBasis": vc.get("labelBasis"),
                    "prediction": pred,
                    "score": score,
                    "videoScore": vid_score,
                    "audioScore": aud_score,
                    "deepfakeVitProb": forensics.get("deepfakeVitProb"),
                    "audioTrackPresent": aud_present,
                    "audioExtracted": aud_extracted,
                    "ffmpegAudioUsed": ffmpeg_audio_ran,
                    "ocrRequested": bool(vc.get("expectOcr")),
                    "ocrAvailable": ocr_ran_easyocr and len(ocr_text) > 0,
                    "ocrLen": len(ocr_text),
                    "durationMs": dur_ms,
                    **meta,
                    "warnings": warns,
                    "validationErrors": val_errs,
                }
            )

        # Aggregate counts, accuracy, real_flagged false positives, durations, and suite status
        summary: dict[str, Any] = {}
        test_counts: dict[str, Any] = {}
        newly_flagged_real: list[dict[str, Any]] = []

        for mod in ("text", "link", "image", "audio", "video"):
            rows = report["results"][mod]
            skipped_mod = [s for s in skipped_cases if s["modality"] == mod]
            labeled = [x for x in rows if x.get("expected") is not None]
            unlabeled = [x for x in rows if x.get("expected") is None]
            passed = [x for x in labeled if x["prediction"] == x["expected"]]
            failed_pred = [x for x in labeled if x["prediction"] != x["expected"]]
            real_flagged = [x["id"] for x in labeled if x["expected"] == 0 and x["prediction"] == 1]
            for x in labeled:
                if x["expected"] == 0 and x["prediction"] == 1:
                    newly_flagged_real.append({"modality": mod, "id": x["id"], "score": x["score"]})

            durs = [float(x["durationMs"]) for x in rows]
            warn_cnt = sum(len(x["warnings"]) for x in rows)
            val_err_cnt = sum(len(x["validationErrors"]) for x in rows)

            test_counts[mod] = {
                "configured": len(rows) + len(skipped_mod),
                "executed": len(rows),
                "labeled": len(labeled),
                "unlabeled": len(unlabeled),
                "skipped": len(skipped_mod),
                "passed": len(passed),
                "failed": len(failed_pred),
            }
            mod_sum: dict[str, Any] = {
                **test_counts[mod],
                "accuracyPct": round((len(passed) / len(labeled)) * 100.0, 2) if labeled else None,
                "realFlagged": real_flagged,
                "warningCount": warn_cnt,
                "validationErrorCount": val_err_cnt,
                "avgDurationMs": round(sum(durs) / len(durs), 2) if durs else None,
                "maxDurationMs": round(max(durs), 2) if durs else None,
            }
            if mod == "video":
                mod_sum["audioTrackExtractedCount"] = sum(1 for x in rows if x.get("audioExtracted"))
                mod_sum["ocrExtractedCount"] = sum(1 for x in rows if x.get("ocrAvailable"))
            summary[mod] = mod_sum

            if failed_pred:
                failure_reasons.append(f"[{mod}] {len(failed_pred)} wrong prediction(s): {[x['id'] for x in failed_pred]}")
            if real_flagged:
                failure_reasons.append(f"[{mod}] real_flagged false positive(s): {real_flagged}")
            if val_err_cnt:
                failure_reasons.append(f"[{mod}] {val_err_cnt} model/response validation error(s)")
            if warn_cnt:
                failure_reasons.append(f"[{mod}] {warn_cnt} fallback/availability warning(s)")
            if not rows:
                incomplete_reasons.append(f"[{mod}] 0 test cases executed")

        if missing_fixtures:
            incomplete_reasons.append(f"{len(missing_fixtures)} required fixture(s) missing")
        if skipped_cases:
            incomplete_reasons.append(f"{len(skipped_cases)} test case(s) skipped")

        if failure_reasons:
            report["status"] = "FAILED"
        elif incomplete_reasons:
            report["status"] = "INCOMPLETE"
        else:
            report["status"] = "PASSED"

        report["statusReasons"] = failure_reasons + incomplete_reasons
        report["summary"] = summary
        report["testCounts"] = test_counts
        report["newlyFlaggedRealSamples"] = newly_flagged_real
        return report
    finally:
        ctx.__exit__(None, None, None)


def compare_against_baseline(
    baseline: dict[str, Any],
    candidate: dict[str, Any],
    *,
    score_tolerance: float = 5.0,
    prob_tolerance: float = 0.05,
) -> dict[str, Any]:
    """Compare candidate run against a saved local baseline across scores, predictions, models, and warnings."""
    mismatches: list[dict[str, Any]] = []
    missing_from_candidate: list[str] = []
    newly_flagged_real: list[dict[str, Any]] = []
    fallback_substitutions: list[dict[str, Any]] = []
    case_diffs: list[dict[str, Any]] = []

    for mod in ("text", "link", "image", "audio", "video"):
        b_map = {r["id"]: r for r in baseline.get("results", {}).get(mod, [])}
        c_map = {r["id"]: r for r in candidate.get("results", {}).get(mod, [])}
        for k, b in b_map.items():
            c = c_map.get(k)
            if not c:
                msg = f"[{mod}] Missing case in candidate: {k}"
                missing_from_candidate.append(msg)
                mismatches.append({"modality": mod, "id": k, "type": "missing_case", "detail": msg})
                continue

            b_score = float(b["score"])
            c_score = float(c["score"])
            score_delta = round(abs(b_score - c_score), 4)

            diff_entry: dict[str, Any] = {
                "modality": mod,
                "id": k,
                "localPrediction": b.get("prediction"),
                "cloudPrediction": c.get("prediction"),
                "localScore": b_score,
                "cloudScore": c_score,
                "scoreDelta": score_delta,
                "localDurationMs": b.get("durationMs"),
                "cloudDurationMs": c.get("durationMs"),
            }

            if b.get("prediction") is not None and b.get("prediction") != c.get("prediction"):
                detail = f"local_pred={b.get('prediction')} vs cloud_pred={c.get('prediction')}"
                mismatches.append({"modality": mod, "id": k, "type": "prediction_mismatch", "detail": detail})

            if c.get("expected") == 0 and c.get("prediction") == 1:
                rf_entry = {
                    "modality": mod,
                    "id": k,
                    "localPrediction": b.get("prediction"),
                    "localScore": b_score,
                    "cloudScore": c_score,
                }
                newly_flagged_real.append(rf_entry)
                mismatches.append({"modality": mod, "id": k, "type": "real_flagged", "detail": f"expected=0 flagged as 1 (score={c_score})"})

            if score_delta > score_tolerance:
                mismatches.append(
                    {"modality": mod, "id": k, "type": "score_drift", "detail": f"local={b_score} vs cloud={c_score} (delta={score_delta})"}
                )

            for prob_key in ("deepfakeVitProb", "audioWav2VecProb"):
                bp, cp = b.get(prob_key), c.get(prob_key)
                if isinstance(bp, (int, float)) and isinstance(cp, (int, float)):
                    pdelta = round(abs(float(bp) - float(cp)), 6)
                    diff_entry[f"{prob_key}Delta"] = pdelta
                    if pdelta > prob_tolerance:
                        mismatches.append(
                            {"modality": mod, "id": k, "type": f"{prob_key}_drift", "detail": f"local={bp} vs cloud={cp} (delta={pdelta})"}
                        )

            if b.get("neuralModelAvailable") != c.get("neuralModelAvailable"):
                mismatches.append(
                    {
                        "modality": mod,
                        "id": k,
                        "type": "neural_availability_changed",
                        "detail": f"local={b.get('neuralModelAvailable')} vs cloud={c.get('neuralModelAvailable')}",
                    }
                )

            if b.get("neuralStatus") != c.get("neuralStatus"):
                sub = {"modality": mod, "id": k, "localStatus": b.get("neuralStatus"), "cloudStatus": c.get("neuralStatus")}
                fallback_substitutions.append(sub)
                mismatches.append(
                    {"modality": mod, "id": k, "type": "neural_status_changed", "detail": f"{b.get('neuralStatus')} -> {c.get('neuralStatus')}"}
                )

            if b.get("primaryEngine") != c.get("primaryEngine"):
                sub = {"modality": mod, "id": k, "localEngine": b.get("primaryEngine"), "cloudEngine": c.get("primaryEngine")}
                fallback_substitutions.append(sub)
                mismatches.append(
                    {"modality": mod, "id": k, "type": "engine_changed", "detail": f"{b.get('primaryEngine')} -> {c.get('primaryEngine')}"}
                )

            b_warns = sorted(str(w) for w in (b.get("warnings") or []))
            c_warns = sorted(str(w) for w in (c.get("warnings") or []))
            if b_warns != c_warns:
                mismatches.append(
                    {"modality": mod, "id": k, "type": "warnings_changed", "detail": f"local={b_warns} vs cloud={c_warns}"}
                )

            if mod == "video":
                if bool(b.get("audioExtracted")) != bool(c.get("audioExtracted")):
                    mismatches.append(
                        {"modality": mod, "id": k, "type": "video_audio_extraction_changed", "detail": f"local={b.get('audioExtracted')} vs cloud={c.get('audioExtracted')}"}
                    )
                if bool(b.get("ocrAvailable")) != bool(c.get("ocrAvailable")):
                    mismatches.append(
                        {"modality": mod, "id": k, "type": "video_ocr_changed", "detail": f"local={b.get('ocrAvailable')} vs cloud={c.get('ocrAvailable')}"}
                    )

            case_diffs.append(diff_entry)

    comp_status = "PASSED"
    if mismatches:
        comp_status = "INCOMPLETE" if len(missing_from_candidate) == len(mismatches) else "FAILED"

    b_off = baseline.get("offlineEvalEnv")
    c_off = candidate.get("offlineEvalEnv")
    mode_note = None
    if b_off != c_off and (b_off == "1" or c_off == "1"):
        mode_note = (
            f"Evaluation mode differs (baseline offlineEvalEnv={b_off!r}, candidate offlineEvalEnv={c_off!r}): "
            "live Groq Whisper ASR / LiveNews RSS differences on text/audio/verify_news video may reflect live LLM/ASR execution rather than model checkpoint drift. "
            "Run local baseline with `--live-groq` (or run container with SATYACHECK_OFFLINE_EVAL=1) for exact apples-to-apples parity."
        )

    return {
        "status": comp_status,
        "scoreTolerance": score_tolerance,
        "probTolerance": prob_tolerance,
        "modeParityNote": mode_note,
        "mismatchCount": len(mismatches),
        "missingFromCandidate": missing_from_candidate,
        "newlyFlaggedRealSamples": newly_flagged_real,
        "fallbackSubstitutions": fallback_substitutions,
        "mismatches": mismatches,
        "caseDiffs": case_diffs,
    }


def _resolve_fixtures_dir(cli_dir: str | None) -> Path | None:
    raw = cli_dir or os.environ.get(DEFAULT_FIXTURES_ENV)
    return Path(raw).expanduser() if raw and raw.strip() else None


def main() -> int:
    parser = argparse.ArgumentParser(description="TruthLens AI End-to-End Multimodal Regression Suite")
    parser.add_argument("--base-url", default=None, help="Target deployed FastAPI URL (omit for local ASGI TestClient).")
    parser.add_argument("--baseline", default=None, help="Path to local baseline JSON to compare against.")
    parser.add_argument("--output", default=None, help="Optional path to save full JSON report.")
    parser.add_argument(
        "--fixtures-dir",
        default=None,
        help=f"Optional portable fixture directory (overrides {DEFAULT_FIXTURES_ENV}).",
    )
    parser.add_argument("--score-tolerance", type=float, default=5.0, help="Max allowed float risk score delta vs baseline.")
    parser.add_argument("--timeout", type=float, default=300.0, help="HTTP request timeout in seconds for remote --base-url mode.")
    parser.add_argument("--live-groq", action="store_true", help="Enable live Groq+RSS calls when running local mode.")
    args = parser.parse_args()

    fixtures_dir = _resolve_fixtures_dir(args.fixtures_dir)
    rep = run_suite(base_url=args.base_url, timeout_sec=args.timeout, offline_eval=not args.live_groq, fixtures_dir=fixtures_dir)

    if args.baseline:
        base_path = Path(args.baseline)
        if not base_path.is_file():
            rep["status"] = "INCOMPLETE"
            rep["statusReasons"].append(f"Baseline file not found: {base_path}")
        else:
            base_rep = json.loads(base_path.read_text(encoding="utf-8"))
            comp = compare_against_baseline(base_rep, rep, score_tolerance=args.score_tolerance)
            rep["baselineComparison"] = comp
            if comp["status"] == "FAILED":
                rep["status"] = "FAILED"
                rep["statusReasons"].append(f"Baseline comparison found {comp['mismatchCount']} regression/drift item(s).")
            elif comp["status"] == "INCOMPLETE" and rep["status"] == "PASSED":
                rep["status"] = "INCOMPLETE"
                rep["statusReasons"].append("Baseline comparison missing candidate cases.")

    rendered = json.dumps(rep, indent=2, ensure_ascii=False)
    if args.output:
        Path(args.output).write_text(rendered, encoding="utf-8")
    print(rendered)

    if rep["status"] == "PASSED":
        return 0
    if rep["status"] == "INCOMPLETE":
        return 2
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
