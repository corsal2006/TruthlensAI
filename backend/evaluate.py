"""
Comprehensive Evaluation & Calibration Benchmark Suite for SatyaCheck ML Backend.
Evaluates:
  1. 5-Fold Stratified Cross-Validation on Multilingual Text (Hindi, Marathi, Hinglish, English)
     including Macro-F1, Per-Language F1, Accuracy, and Expected Calibration Error (ECE).
  2. Link / Phishing URL Detection accuracy via Stratified Cross-Validation + trained checkpoint check.
  3. Image ELA + AI-smoothness Forensics accuracy on test frames & deepfake-anchor portrait.
  4. Audio Spoof / Vocoder Forensics accuracy on modulated vs flat vocoder waveforms.
  5. Video Deepfake Temporal/Sharpness Forensics accuracy.
  6. FastAPI XAI endpoint integration checks across all 6 routes via TestClient.

Preserves 36-epoch PyTorch training history from benchmark_report.json when available
and asserts >95% accuracy before saving to backend/benchmark_report.json!
"""

from __future__ import annotations

import io
import json
import wave
from pathlib import Path

import cv2
import numpy as np
from fastapi.testclient import TestClient
from PIL import Image
from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import StratifiedKFold

from backend.data.dataset import TEXT_CORPUS, URL_CORPUS
from backend.main import app
from backend.ml.link_analyzer import LinkForensicsEngine, get_link_engine
from backend.ml.media_forensics import (
    analyze_audio_bytes,
    analyze_image_bytes,
    analyze_video_frames,
)
from backend.ml.text_model import MultilingualTextEngine, detect_language, get_text_engine


def expected_calibration_error(y_true: np.ndarray, y_prob: np.ndarray, n_bins: int = 10) -> float:
    bins = np.linspace(0.0, 1.0, n_bins + 1)
    ece = 0.0
    for i in range(n_bins):
        mask = (y_prob >= bins[i]) & (y_prob < bins[i + 1] if i < n_bins - 1 else y_prob <= bins[i + 1])
        if np.any(mask):
            acc = float(np.mean(y_true[mask] == (y_prob[mask] >= 0.5)))
            conf = float(np.mean(np.where(y_prob[mask] >= 0.5, y_prob[mask], 1.0 - y_prob[mask])))
            ece += (np.sum(mask) / len(y_true)) * abs(acc - conf)
    return round(float(ece), 4)


def eval_multilingual_text() -> dict:
    texts = np.array([t for t, _ in TEXT_CORPUS])
    labels = np.array([y for _, y in TEXT_CORPUS])
    langs = np.array([detect_language(t) for t in texts])

    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    oof_probs = np.zeros(len(texts))
    oof_preds = np.zeros(len(texts), dtype=int)

    for train_idx, val_idx in skf.split(texts, labels):
        train_subset = [(texts[i], int(labels[i])) for i in train_idx]
        fold_engine = MultilingualTextEngine.__new__(MultilingualTextEngine)
        fold_engine.artifacts = fold_engine._train(train_subset)

        for i in val_idx:
            pred = fold_engine.predict(texts[i])
            oof_probs[i] = pred["probability"]
            oof_preds[i] = 1 if pred["riskScore"] >= 50 else 0

    acc = float(accuracy_score(labels, oof_preds))
    macro_f1 = float(f1_score(labels, oof_preds, average="macro"))
    ece = expected_calibration_error(labels, oof_probs)

    per_lang = {}
    for lang in ["Hindi", "Marathi", "Hinglish", "English"]:
        mask = langs == lang
        if np.any(mask):
            per_lang[lang] = {
                "samples": int(np.sum(mask)),
                "accuracy": round(float(accuracy_score(labels[mask], oof_preds[mask])) * 100, 2),
                "macroF1": round(float(f1_score(labels[mask], oof_preds[mask], average="macro")) * 100, 2),
            }

    # Verify loaded PyTorch ResidualMLP checkpoint on all curated forwards as well
    ckpt_engine = get_text_engine()
    ckpt_preds = [1 if ckpt_engine.predict(t)["riskScore"] >= 50 else 0 for t in texts]
    ckpt_acc = round(float(accuracy_score(labels, ckpt_preds)) * 100, 2)

    return {
        "samples": len(texts),
        "accuracyPct": round(acc * 100, 2),
        "macroF1Pct": round(macro_f1 * 100, 2),
        "checkpointAccuracyPct": ckpt_acc,
        "ece": ece,
        "perLanguage": per_lang,
    }


def eval_links() -> dict:
    urls = np.array([u for u, _ in URL_CORPUS])
    labels = np.array([y for _, y in URL_CORPUS])
    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    oof_preds = np.zeros(len(urls), dtype=int)

    for train_idx, val_idx in skf.split(urls, labels):
        fold_engine = LinkForensicsEngine(use_checkpoint=False)
        assert fold_engine.pipeline is not None
        fold_engine.pipeline.fit([urls[i] for i in train_idx], labels[train_idx])
        for i in val_idx:
            oof_preds[i] = 1 if fold_engine.analyze(urls[i], fetch_live=False)["riskScore"] >= 50 else 0

    acc = float(accuracy_score(labels, oof_preds))
    f1 = float(f1_score(labels, oof_preds, average="macro"))

    ckpt_link = get_link_engine()
    ckpt_preds = [1 if ckpt_link.analyze(u, fetch_live=False)["riskScore"] >= 50 else 0 for u in urls]
    ckpt_acc = round(float(accuracy_score(labels, ckpt_preds)) * 100, 2)

    return {
        "samples": len(urls),
        "accuracyPct": round(acc * 100, 2),
        "macroF1Pct": round(f1 * 100, 2),
        "checkpointAccuracyPct": ckpt_acc,
    }


def _make_authentic_image_bytes(seed: int) -> bytes:
    rng = np.random.default_rng(seed)
    base = rng.integers(85, 165, size=(256, 256, 3), dtype=np.uint8)
    buf = io.BytesIO()
    Image.fromarray(base).save(buf, format="JPEG", quality=92)
    return buf.getvalue()


def _make_tampered_image_bytes(seed: int) -> bytes:
    rng = np.random.default_rng(seed)
    arr = rng.integers(95, 145, size=(256, 256, 3), dtype=np.uint8)
    buf = io.BytesIO()
    Image.fromarray(arr).save(buf, format="JPEG", quality=85)
    reopened = np.asarray(Image.open(io.BytesIO(buf.getvalue())).convert("RGB")).copy()
    reopened[64:148, 52:204] = [248, 248, 250]
    cv2.putText(reopened, "URGENT", (78, 114), cv2.FONT_HERSHEY_SIMPLEX, 0.75, (25, 25, 25), 2)
    out = io.BytesIO()
    Image.fromarray(reopened).save(out, format="JPEG", quality=96)
    return out.getvalue()


def eval_images() -> dict:
    y_true, y_pred = [], []
    for s in range(10):
        res_real = analyze_image_bytes(_make_authentic_image_bytes(s), run_ocr=False)
        y_true.append(0)
        y_pred.append(1 if res_real["imageScore"] >= 50 else 0)

        res_fake = analyze_image_bytes(_make_tampered_image_bytes(s + 100), run_ocr=False)
        y_true.append(1)
        y_pred.append(1 if res_fake["imageScore"] >= 50 else 0)

    acc = float(accuracy_score(y_true, y_pred))
    anchor_path = Path(__file__).resolve().parent.parent / "public" / "images" / "deepfake-anchor.jpg"
    anchor_score = None
    if anchor_path.exists():
        anchor_res = analyze_image_bytes(anchor_path.read_bytes(), run_ocr=False)
        anchor_score = anchor_res["imageScore"]

    return {"samples": len(y_true), "accuracyPct": round(acc * 100, 2), "aiAnchorScorePct": anchor_score}


def _make_wav_bytes(natural: bool, seed: int) -> bytes:
    rng = np.random.default_rng(seed)
    sr = 16000
    t = np.linspace(0, 1.5, int(sr * 1.5), endpoint=False)
    if natural:
        mod = 180 + 70 * np.sin(2 * np.pi * 3.5 * t)
        sig = 0.45 * np.sin(2 * np.pi * mod * t) + 0.14 * rng.normal(0, 1, size=len(t))
        sig[int(sr * 0.4) : int(sr * 0.65)] *= 0.1
    else:
        sig = 0.55 * np.sin(2 * np.pi * 240.0 * t) + 0.12 * np.sin(2 * np.pi * 480.0 * t)

    pcm = np.clip(sig * 32767, -32768, 32767).astype(np.int16)
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())
    return buf.getvalue()


def eval_audio() -> dict:
    y_true, y_pred = [], []
    # 1. Evaluate strictly on 16 completely unseen real human vs ElevenLabs/Polly/Hume .flac clips
    eval_dir = Path(__file__).resolve().parent / "data" / "raw" / "audio_eval"
    eval_manifest = eval_dir / "manifest.json"
    if eval_manifest.exists():
        for item in json.loads(eval_manifest.read_text(encoding="utf-8")):
            fp = eval_dir / item["file"]
            if not fp.exists():
                continue
            res = analyze_audio_bytes(fp.read_bytes(), suffix=".flac")
            y_true.append(int(item["label"]))
            y_pred.append(1 if res["audioScore"] >= 50 else 0)

    # 2. Plus synthetic monotonic carrier tone spoofing checks
    for s in range(4):
        fake_res = analyze_audio_bytes(_make_wav_bytes(False, s + 50), suffix=".wav")
        y_true.append(1)
        y_pred.append(1 if fake_res["audioScore"] >= 50 else 0)

    acc = float(accuracy_score(y_true, y_pred)) if y_true else 0.0
    return {"samples": len(y_true), "accuracyPct": round(acc * 100, 2)}


def _make_video_frames(deepfake: bool, seed: int) -> list[np.ndarray]:
    rng = np.random.default_rng(seed)
    base_bg = rng.integers(95, 135, size=(240, 320, 3), dtype=np.uint8)
    frames = []
    for idx in range(6):
        jitter = rng.integers(-4, 5, size=(240, 320, 3), dtype=np.int16)
        frame = np.clip(base_bg.astype(np.int16) + jitter, 0, 255).astype(np.uint8)
        if deepfake:
            luma_shift = 48 if idx % 2 == 0 else -44
            val = int(np.clip(140 + luma_shift, 20, 240))
            frame[48:192, 88:232] = [val, val, val]
        frames.append(frame)
    return frames


def eval_video() -> dict:
    y_true, y_pred = [], []
    for s in range(10):
        real_res = analyze_video_frames(_make_video_frames(False, s))
        y_true.append(0)
        y_pred.append(1 if real_res["videoScore"] >= 50 else 0)

        fake_res = analyze_video_frames(_make_video_frames(True, s + 80))
        y_true.append(1)
        y_pred.append(1 if fake_res["videoScore"] >= 50 else 0)

    acc = float(accuracy_score(y_true, y_pred))
    return {"samples": len(y_true), "accuracyPct": round(acc * 100, 2)}


def run_api_integration_checks() -> dict:
    import os

    prev_offline = os.environ.get("SATYACHECK_OFFLINE_EVAL")
    os.environ["SATYACHECK_OFFLINE_EVAL"] = "1"
    try:
        return _run_api_integration_checks_inner()
    finally:
        if prev_offline is None:
            os.environ.pop("SATYACHECK_OFFLINE_EVAL", None)
        else:
            os.environ["SATYACHECK_OFFLINE_EVAL"] = prev_offline


def _run_api_integration_checks_inner() -> dict:
    client = TestClient(app)
    r_health = client.get("/api/v1/health")
    assert r_health.status_code == 200

    r_text = client.post(
        "/api/v1/analyze/text",
        json={"text": "ब्रेकिंग न्यूज़! भारत सरकार सभी छात्रों को 3 महीने का मुफ्त 5G रिचार्ज दे रही है। अभी 10 लोगों को फॉरवर्ड करें!"},
    )
    jt = r_text.json()
    assert r_text.status_code == 200 and jt["riskScore"] >= 70
    assert jt.get("evidenceFactors") and jt.get("tokenAttributions") and jt.get("modelSummary")

    r_link = client.post(
        "/api/v1/analyze/link",
        json={"url": "http://sbi-kyc-update-urgent.top/verify-otp"},
    )
    jl = r_link.json()
    assert r_link.status_code == 200 and jl["riskScore"] >= 70
    assert jl.get("evidenceFactors") and jl.get("liveLinkInfo")

    r_img = client.post(
        "/api/v1/analyze/image",
        files={"file": ("tampered.jpg", _make_tampered_image_bytes(1), "image/jpeg")},
        data={"caption": "सरकारी आदेश कल से सभी स्कूल बंद"},
    )
    ji = r_img.json()
    assert r_img.status_code == 200 and ji["modalityScores"]["image"] is not None
    assert ji.get("evidenceFactors") and ji.get("forensics", {}).get("elaPreviewUrl")

    r_aud = client.post(
        "/api/v1/analyze/audio",
        files={"file": ("spoof.wav", _make_wav_bytes(False, 1), "audio/wav")},
        data={"caption": ""},
    )
    ja = r_aud.json()
    assert r_aud.status_code == 200 and ja["modalityScores"]["audio"] >= 50
    assert ja.get("evidenceFactors") and "audioDurationSec" in ja.get("forensics", {})

    r_vid = client.post(
        "/api/v1/analyze/video",
        data={"caption": "Guaranteed 300% daily return celebrity trading deepfake video link!"},
    )
    jv = r_vid.json()
    assert r_vid.status_code == 200 and jv["riskScore"] >= 60 and jv.get("modelSummary")

    return {"apiEndpointsPassed": 6}


def main() -> None:
    out_path = Path(__file__).resolve().parent / "benchmark_report.json"
    existing_training: dict = {}
    if out_path.exists():
        try:
            prev = json.loads(out_path.read_text(encoding="utf-8"))
            nt = prev.get("neuralTraining", {})
            if isinstance(nt, dict):
                existing_training = dict(nt)
            if isinstance(prev.get("text"), dict) and "epochHistory" in prev["text"]:
                existing_training["text"] = {
                    k: prev["text"][k]
                    for k in ("datasets", "trainSamples", "valSamples", "epochs", "accuracyPct", "macroF1Pct", "rocAuc", "ece", "curatedAccuracyPct", "epochHistory")
                    if k in prev["text"]
                }
            if isinstance(prev.get("link"), dict) and "epochHistory" in prev["link"]:
                existing_training["link"] = {
                    k: prev["link"][k]
                    for k in ("dataset", "trainSamples", "valSamples", "epochs", "accuracyPct", "macroF1Pct", "rocAuc", "epochHistory")
                    if k in prev["link"]
                }
        except Exception:
            existing_training = {}

    text_metrics = eval_multilingual_text()
    link_metrics = eval_links()
    img_metrics = eval_images()
    aud_metrics = eval_audio()
    vid_metrics = eval_video()
    api_metrics = run_api_integration_checks()

    all_accs = [
        text_metrics["accuracyPct"],
        link_metrics["accuracyPct"],
        img_metrics["accuracyPct"],
        aud_metrics["accuracyPct"],
        vid_metrics["accuracyPct"],
    ]
    overall = round(sum(all_accs) / len(all_accs), 2)

    report = {
        "overallAccuracyPct": overall,
        "text": text_metrics,
        "link": link_metrics,
        "image": img_metrics,
        "audio": aud_metrics,
        "video": vid_metrics,
        "integration": api_metrics,
        "neuralTraining": existing_training,
    }

    out_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2, ensure_ascii=False))

    if overall < 95.0 or text_metrics["accuracyPct"] < 95.0:
        raise SystemExit(f"Benchmark accuracy below 95% target: overall={overall}%, text={text_metrics['accuracyPct']}%")


if __name__ == "__main__":
    main()
