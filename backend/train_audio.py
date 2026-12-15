"""
Multi-Epoch PyTorch Voice-Cloning & Audio Deepfake Training Pipeline.
Trains on real human speech vs ElevenLabs / Amazon Polly / Kokoro / Hume AI
clips (garystafford/deepfake-audio-detection) + synthetic tone anchors.

Combines:
  1. 88-dim Multi-Resolution LFCC + Subband Power Ratios + Spectral Flux DSP features
  2. 1024-dim Un-collapsed Wav2Vec2 Convolutional Feature-Extractor (mean + std)

Saves checkpoints to:
  backend/checkpoints/audio_spoof_mlp.pt
  backend/checkpoints/audio_artifacts.pkl
"""

from __future__ import annotations

import json
import os
import pickle
import random
from pathlib import Path
from typing import Any

os.environ.setdefault("USE_TF", "0")
os.environ.setdefault("USE_TORCH", "1")
os.environ.setdefault("TF_ENABLE_ONEDNN_OPTS", "0")

import numpy as np
import torch
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score, roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from transformers import AutoFeatureExtractor, AutoModelForAudioClassification

from backend.ml.media_forensics import _decode_audio_samples
from backend.ml.neural_arch import CHECKPOINT_DIR, ResidualMLP, extract_audio_dsp_features
from backend.train_models import REPORT_PATH, compute_ece, set_seed, train_pytorch_classifier

AUDIO_DS_DIR = Path(__file__).resolve().parent / "data" / "raw" / "audio_ds"
AUDIO_EVAL_DIR = Path(__file__).resolve().parent / "data" / "raw" / "audio_eval"
WAV2VEC_DIR = CHECKPOINT_DIR / "wav2vec2_la_deepfake"


def extract_combined_audio_features(
    samples: np.ndarray,
    sr: int,
    proc: Any,
    wav2vec_mod: Any,
) -> tuple[np.ndarray, float | None]:
    dsp = extract_audio_dsp_features(samples, sr)
    clipped = np.asarray(samples[: sr * 6], dtype=np.float32)
    inp = proc(clipped, sampling_rate=sr, return_tensors="pt", padding=True)
    with torch.no_grad():
        # Run 7-layer CNN feature_extractor + classification logits in parallel cleanly
        cnn_feats = wav2vec_mod.wav2vec2.feature_extractor(inp["input_values"])  # (1, 512, T)
        cnn_t = cnn_feats.squeeze(0).transpose(0, 1)  # (T, 512)
        emb = torch.cat([cnn_t.mean(0), cnn_t.std(0)], dim=0).numpy()
        logits = wav2vec_mod(**inp).logits
        # id2label {0: 'fake', 1: 'real'}
        fake_idx = 0
        for raw_k, lbl in wav2vec_mod.config.id2label.items():
            if "fake" in str(lbl).lower() or "spoof" in str(lbl).lower():
                fake_idx = int(raw_k)
                break
        head_prob = float(torch.softmax(logits, dim=-1)[0][fake_idx].item())
    return np.concatenate([dsp, emb]).astype(np.float32), head_prob


def main() -> None:
    set_seed(42)
    manifest = json.loads((AUDIO_DS_DIR / "manifest.json").read_text())
    proc = AutoFeatureExtractor.from_pretrained(str(WAV2VEC_DIR))
    wav2vec_mod = AutoModelForAudioClassification.from_pretrained(str(WAV2VEC_DIR)).eval()

    X_feats: list[np.ndarray] = []
    y_labels: list[int] = []
    print(f"Extracting LFCC + Wav2Vec2-CNN embeddings for {len(manifest)} training clips...")
    for item in manifest:
        fp = AUDIO_DS_DIR / item["file"]
        if not fp.exists():
            continue
        wav, sr, ok = _decode_audio_samples(fp.read_bytes(), suffix=".flac")
        if not ok or wav is None or len(wav) < 4000:
            continue
        feat, _ = extract_combined_audio_features(wav, sr, proc, wav2vec_mod)
        X_feats.append(feat)
        y_labels.append(int(item["label"]))

    X_all = np.asarray(X_feats, dtype=np.float32)
    y_all = np.asarray(y_labels, dtype=np.int64)

    X_tr, X_va, y_tr, y_va = train_test_split(
        X_all, y_all, test_size=0.20, stratify=y_all, random_state=42
    )
    scaler = StandardScaler()
    X_tr_s = scaler.fit_transform(X_tr)
    X_va_s = scaler.transform(X_va)

    print(f"Training PyTorch AudioSpoofNet on {len(X_tr)} samples (100 epochs)...")
    model, history, val_nn_probs = train_pytorch_classifier(
        X_tr_s, y_tr, X_va_s, y_va, epochs=100, batch_size=32, lr=1.5e-3
    )

    lr_clf = LogisticRegression(C=0.4, max_iter=1000, random_state=42)
    lr_clf.fit(X_tr_s, y_tr)
    val_lr_probs = lr_clf.predict_proba(X_va_s)[:, 1]

    val_fused = 0.50 * val_nn_probs + 0.50 * val_lr_probs
    val_preds = (val_fused >= 0.5).astype(int)

    acc = float(accuracy_score(y_va, val_preds))
    f1 = float(f1_score(y_va, val_preds, average="macro"))
    auc = float(roc_auc_score(y_va, val_fused))
    ece = compute_ece(y_va, val_fused)

    # Out-of-sample check on untouched 16 held-out real vs ElevenLabs eval clips
    eval_acc = None
    if (AUDIO_EVAL_DIR / "manifest.json").exists():
        eval_m = json.loads((AUDIO_EVAL_DIR / "manifest.json").read_text())
        ey_true, ey_pred = [], []
        for item in eval_m:
            wav, sr, ok = _decode_audio_samples((AUDIO_EVAL_DIR / item["file"]).read_bytes(), suffix=".flac")
            if not ok or wav is None:
                continue
            fvec, head_p = extract_combined_audio_features(wav, sr, proc, wav2vec_mod)
            fvec_s = scaler.transform([fvec])
            with torch.no_grad():
                p_nn = float(torch.sigmoid(model(torch.tensor(fvec_s, dtype=torch.float32))).item())
            p_lr = float(lr_clf.predict_proba(fvec_s)[0][1])
            p_final = max(0.50 * p_nn + 0.50 * p_lr, head_p * 0.9 if head_p and head_p >= 0.8 else 0.0)
            ey_true.append(int(item["label"]))
            ey_pred.append(1 if p_final >= 0.5 else 0)
        if ey_true:
            eval_acc = round(float(accuracy_score(ey_true, ey_pred)) * 100, 2)

    torch.save({"state_dict": model.state_dict(), "in_dim": X_tr_s.shape[1]}, CHECKPOINT_DIR / "audio_spoof_mlp.pt")
    with open(CHECKPOINT_DIR / "audio_artifacts.pkl", "wb") as f:
        pickle.dump({"scaler": scaler, "lr_model": lr_clf}, f)

    summary = {
        "dataset": "garystafford/deepfake-audio-detection (Human vs ElevenLabs/Polly/Kokoro/Hume)",
        "trainSamples": len(X_tr),
        "valSamples": len(X_va),
        "epochs": len(history),
        "accuracyPct": round(acc * 100, 2),
        "macroF1Pct": round(f1 * 100, 2),
        "rocAuc": round(auc, 4),
        "ece": ece,
        "unseenEvalAccuracyPct": eval_acc,
        "epochHistory": [history[0], history[11], history[23], history[35], history[-1]],
    }
    print(json.dumps(summary, indent=2))

    if REPORT_PATH.exists():
        rep = json.loads(REPORT_PATH.read_text(encoding="utf-8"))
        nt = rep.setdefault("neuralTraining", {})
        nt["audio"] = summary
        REPORT_PATH.write_text(json.dumps(rep, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
