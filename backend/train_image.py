"""
Multi-Epoch, Resolution-Normalized, 4-Backbone PyTorch Image & Deepfake Training Pipeline (v3).

Combines orthogonal modern AI & deepfake detectors on BOTH Full Frame and Primary Face / Center Detail crops:
  1. haywoodsloan/ai-image-detector-deploy (SwinV2 modern Imagen/Gemini/Flux/SDXL photorealism vs real)
  2. dima806/deepfake_vs_real_image_detection (ViT facial deepfake & face-swap specialist)
  3. Smogy/SMOGY-Ai-images-detector (synthetic detail/lighting detector)
  4. Ateeqq/ai-vs-human-image-detector (SigLIP AI vs organic human micro-texture)
plus 6 face-aware consensus gates and 12 core ELA / 2D-FFT / SRM / RGB-noise physics cues (42 compact
domain-invariant features — intentionally excluding raw semantic scene embeddings to prevent topic overfitting).

Balances Parveshiiii/AI-vs-Real, eddyfox8812/ai-vs-real-2k-images, and JamieWithofs/Deepfake-and-real-images,
trains a regularized 48-epoch PyTorch ResidualMLP (`ImageDeepfakeNet v3`) + L2 LogisticRegression meta-head,
and evaluates strictly against untouched Real Photography, Face Deepfakes, and Gemini AI imagery.
"""

from __future__ import annotations

import io
import json
import os
import pickle
import random
import time
from pathlib import Path
from typing import Any

os.environ.setdefault("USE_TF", "0")
os.environ.setdefault("USE_TORCH", "1")
os.environ.setdefault("TF_ENABLE_ONEDNN_OPTS", "0")

import numpy as np
import pandas as pd
import torch
from PIL import Image
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score, roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

from backend.ml.neural_arch import CHECKPOINT_DIR
from backend.ml.vision_ensemble import (
    VISION_REPOS,
    extract_multicrop_features,
    load_vision_backbones,
)
from backend.train_models import REPORT_PATH, compute_ece, set_seed, train_pytorch_classifier

RAW_DIR = Path(__file__).resolve().parent / "data" / "raw"
MLP_HIDDEN = 128
MLP_DROPOUT = 0.30


def _normalize_train_image(pil_img: Image.Image, rng: random.Random) -> Image.Image:
    """Equalize aspect/resolution & JPEG distribution across Real and AI classes to remove format shortcuts."""
    im = pil_img.convert("RGB")
    target_max = rng.choice([360, 480, 640, 800])
    if max(im.size) > target_max:
        im = im.copy()
        im.thumbnail((target_max, target_max), Image.Resampling.LANCZOS)
    if rng.random() < 0.85:
        buf = io.BytesIO()
        im.save(buf, format="JPEG", quality=rng.choice([72, 80, 88, 92, 95]))
        buf.seek(0)
        return Image.open(buf).convert("RGB")
    return im


def main() -> None:
    t0 = time.perf_counter()
    set_seed(42)
    rng = random.Random(42)

    images: list[Image.Image] = []
    labels: list[int] = []  # 1 = AI/Deepfake, 0 = Real
    source_counts = {
        "parvesh_ai": 0,
        "parvesh_real": 0,
        "eddyfox_ai": 0,
        "eddyfox_real": 0,
        "jamie_deepfake": 0,
        "jamie_real": 0,
    }

    pv_ai_pq = RAW_DIR / "parvesh_ai_rows.parquet"
    if pv_ai_pq.exists():
        df_pa = pd.read_parquet(pv_ai_pq)
        df_pa = df_pa[df_pa["label"] == 0].head(80)
        for _, r in df_pa.iterrows():
            im = Image.open(io.BytesIO(r["bytes"]))
            images.append(_normalize_train_image(im, rng))
            labels.append(1)
            source_counts["parvesh_ai"] += 1

    pv_real_pq = RAW_DIR / "parvesh_train_0.parquet"
    if pv_real_pq.exists():
        df_pr = pd.read_parquet(pv_real_pq)
        df_pr = df_pr[df_pr["binary_label"] == 1].iloc[:2500].sample(n=80, random_state=42)
        for _, r in df_pr.iterrows():
            im = Image.open(io.BytesIO(r["image"]["bytes"]))
            images.append(_normalize_train_image(im, rng))
            labels.append(0)
            source_counts["parvesh_real"] += 1

    ed_tr_pq = RAW_DIR / "eddyfox_train.parquet"
    if ed_tr_pq.exists():
        df_ed = pd.read_parquet(ed_tr_pq)
        df_ed_ai = df_ed[df_ed["label"] == 0].sample(n=min(50, len(df_ed[df_ed["label"] == 0])), random_state=42)
        for _, r in df_ed_ai.iterrows():
            im = Image.open(io.BytesIO(r["image"]["bytes"]))
            images.append(_normalize_train_image(im, rng))
            labels.append(1)
            source_counts["eddyfox_ai"] += 1

        df_ed_real = df_ed[df_ed["label"] == 1].sample(n=min(240, len(df_ed[df_ed["label"] == 1])), random_state=42)
        kept_ed_real = 0
        for _, r in df_ed_real.iterrows():
            im = Image.open(io.BytesIO(r["image"]["bytes"]))
            if min(im.size) < 300:
                continue
            images.append(_normalize_train_image(im, rng))
            labels.append(0)
            kept_ed_real += 1
            if kept_ed_real >= 50:
                break
        source_counts["eddyfox_real"] = kept_ed_real

    jm_pq = RAW_DIR / "jamie_deepfake_test.parquet"
    if jm_pq.exists():
        df_jm = pd.read_parquet(jm_pq)
        for _, r in df_jm[df_jm["label"] == 0].iloc[:3000].sample(n=50, random_state=42).iterrows():
            im = Image.open(io.BytesIO(r["image"]["bytes"]))
            images.append(_normalize_train_image(im, rng))
            labels.append(1)
            source_counts["jamie_deepfake"] += 1
        for _, r in df_jm[df_jm["label"] == 1].iloc[:3000].sample(n=50, random_state=42).iterrows():
            im = Image.open(io.BytesIO(r["image"]["bytes"]))
            images.append(_normalize_train_image(im, rng))
            labels.append(0)
            source_counts["jamie_real"] += 1

    print(f"Loaded resolution-normalized dataset ({len(images)} total): {source_counts}", flush=True)
    backbones = load_vision_backbones(local_only=True)
    print(f"Loaded {len(backbones)} Dream Team vision backbones: {[b[1] for b in backbones]}", flush=True)

    print("Extracting 4-backbone multi-crop signals + SRM/2D-FFT spectral physics...", flush=True)
    bundle = extract_multicrop_features(images, backbones=backbones, batch_size=32, verbose=True)
    X_all = bundle["compactFeatures"]
    y_all = np.asarray(labels, dtype=np.int64)

    X_tr, X_va, y_tr, y_va = train_test_split(
        X_all, y_all, test_size=0.20, stratify=y_all, random_state=42
    )

    scaler = StandardScaler()
    X_tr_s = scaler.fit_transform(X_tr)
    X_va_s = scaler.transform(X_va)

    print(
        f"Training PyTorch ImageDeepfakeNet v3 on {X_tr_s.shape[0]} samples x {X_tr_s.shape[1]} domain-invariant dims (48 epochs)...",
        flush=True,
    )
    mlp_model, history, val_nn_probs = train_pytorch_classifier(
        X_tr_s,
        y_tr,
        X_va_s,
        y_va,
        epochs=48,
        batch_size=32,
        lr=9.5e-4,
        weight_decay=8e-3,
        hidden=MLP_HIDDEN,
        dropout=MLP_DROPOUT,
    )

    lr_head = LogisticRegression(C=0.25, max_iter=1000, random_state=42)
    lr_head.fit(X_tr_s, y_tr)
    val_lr_probs = lr_head.predict_proba(X_va_s)[:, 1]
    val_probs = 0.55 * val_nn_probs + 0.45 * val_lr_probs
    val_preds = (val_probs >= 0.50).astype(int)

    acc = round(float(accuracy_score(y_va, val_preds)) * 100, 2)
    f1 = round(float(f1_score(y_va, val_preds, average="macro")) * 100, 2)
    auc = round(float(roc_auc_score(y_va, val_probs)), 4)
    ece = compute_ece(y_va, val_probs)
    print(f"Validation -> Acc: {acc}% | Macro-F1: {f1}% | ROC-AUC: {auc} | ECE: {ece}", flush=True)

    # Strict Zero-Shot Out-Of-Distribution Check on untouched Real Photos, Gemini AI images, & held-out Deepfakes
    unseen_imgs: list[Image.Image] = []
    unseen_labels: list[int] = []
    unseen_names: list[str] = []

    for p in sorted((RAW_DIR / "real_photo_eval").glob("*")):
        if p.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp"):
            unseen_imgs.append(Image.open(p).convert("RGB"))
            unseen_labels.append(0)
            unseen_names.append(p.name)

    if jm_pq.exists():
        df_jm = pd.read_parquet(jm_pq)
        for i, (_, r) in enumerate(df_jm[df_jm["label"] == 1].iloc[3500:3510].iterrows()):
            unseen_imgs.append(Image.open(io.BytesIO(r["image"]["bytes"])).convert("RGB"))
            unseen_labels.append(0)
            unseen_names.append(f"jm_real_{i}")
        for i, (_, r) in enumerate(df_jm[df_jm["label"] == 0].iloc[3500:3510].iterrows()):
            unseen_imgs.append(Image.open(io.BytesIO(r["image"]["bytes"])).convert("RGB"))
            unseen_labels.append(1)
            unseen_names.append(f"jm_fake_{i}")

    artifact_dir = Path(r"C:\Users\megha\.gemini\antigravity\brain\98464e83-3109-4df0-86b7-12080dd2f13a")
    for p in sorted(artifact_dir.glob("*.jpg")):
        unseen_imgs.append(Image.open(p).convert("RGB"))
        unseen_labels.append(1)
        unseen_names.append(p.name)

    unseen_acc = None
    if unseen_imgs:
        u_bundle = extract_multicrop_features(unseen_imgs, backbones=backbones, batch_size=16)
        X_u = scaler.transform(u_bundle["compactFeatures"])
        with torch.no_grad():
            p_u_nn = torch.sigmoid(mlp_model(torch.tensor(X_u, dtype=torch.float32))).numpy()
        p_u_lr = lr_head.predict_proba(X_u)[:, 1]
        p_u = 0.55 * p_u_nn + 0.45 * p_u_lr
        y_u = np.asarray(unseen_labels, dtype=int)
        unseen_preds = (p_u >= 0.50).astype(int)
        unseen_acc = round(float(accuracy_score(y_u, unseen_preds)) * 100, 2)
        real_n = int(np.sum(y_u == 0))
        ai_n = int(np.sum(y_u == 1))
        real_ok = int(np.sum((y_u == 0) & (unseen_preds == 0)))
        ai_ok = int(np.sum((y_u == 1) & (unseen_preds == 1)))
        print(
            f"Unseen Held-Out Generalization -> Acc: {unseen_acc}% (Real {real_ok}/{real_n}, AI/DF {ai_ok}/{ai_n})",
            flush=True,
        )
        for nm, yt, yp, pr in zip(unseen_names, y_u.tolist(), unseen_preds.tolist(), p_u.tolist()):
            mark = "OK" if yt == yp else "MISS"
            print(f"  [{mark}] y={yt} p={pr:.3f} {nm}", flush=True)

    torch.save(
        {
            "state_dict": mlp_model.state_dict(),
            "in_dim": int(X_tr_s.shape[1]),
            "hidden": MLP_HIDDEN,
            "dropout": MLP_DROPOUT,
            "val_acc": acc,
            "val_macro_f1": f1,
            "version": 3,
        },
        CHECKPOINT_DIR / "image_deepfake_mlp.pt",
    )
    with open(CHECKPOINT_DIR / "image_artifacts.pkl", "wb") as f:
        pickle.dump(
            {
                "version": 3,
                "scaler": scaler,
                "lr_model": lr_head,
                "repos": [repo for _s, repo in VISION_REPOS],
            },
            f,
        )

    report = json.loads(REPORT_PATH.read_text(encoding="utf-8")) if REPORT_PATH.exists() else {}
    report.setdefault("neuralTraining", {})
    report["neuralTraining"]["image"] = {
        "dataset": "Parveshiiii/AI-vs-Real + eddyfox8812/ai-vs-real-2k-images + JamieWithofs/Deepfake-and-real-images",
        "sources": source_counts,
        "trainSamples": int(len(X_tr)),
        "valSamples": int(len(X_va)),
        "featureDim": int(X_tr_s.shape[1]),
        "epochs": 48,
        "accuracyPct": acc,
        "macroF1Pct": f1,
        "rocAuc": auc,
        "ece": ece,
        "unseenEvalAccuracyPct": unseen_acc,
        "epochHistory": history,
    }
    REPORT_PATH.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"Saved ImageDeepfakeNet v3 cleanly in {time.perf_counter()-t0:.1f}s.", flush=True)


if __name__ == "__main__":
    main()
