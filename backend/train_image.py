"""
Train & evaluate `ImageDeepfakeNet v4` (4-Backbone Dual-Crop Vision + HistGradientBoosting + SRM/FFT Physics).
Combines calibrated features from 4 diverse Vision detectors (`haywood`, `dima_df`, `smogy`, `ateeqq`)
across both Full Frame and Primary Face / Center Detail crops + 12 domain-invariant ELA/2D-FFT spectral cues,
trained on a strictly disjoint 1,290-image multi-generator corpus (`eddyfox` SD, `ai_vs_real_test` modern
photoreal diffusion, `jamie` FaceSwap, `parvesh` AI & natural Wikimedia web scenes) for 150 epochs.
"""

from __future__ import annotations

import hashlib
import io
import json
import os
import pickle
import random
import sys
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
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score, roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

from backend.ml.neural_arch import CHECKPOINT_DIR, extract_focus_crop, extract_image_spectral_features, get_haar_face_cascade
from backend.ml.vision_ensemble import extract_multicrop_features, load_vision_backbones
from backend.train_models import set_seed, train_pytorch_classifier

RAW_DIR = Path(__file__).resolve().parent / "data" / "raw"
SCRATCH_V4_CACHE = Path(r"C:\Users\megha\.gemini\antigravity\brain\98464e83-3109-4df0-86b7-12080dd2f13a\scratch\v4_meta_cache.pkl")
SCRATCH_WEBP_CACHE = Path(r"C:\Users\megha\.gemini\antigravity\brain\98464e83-3109-4df0-86b7-12080dd2f13a\scratch\webp_240_train_cache.pkl")
SCRATCH_POOLS_CACHE = Path(r"C:\Users\megha\.gemini\antigravity\brain\98464e83-3109-4df0-86b7-12080dd2f13a\scratch\packed_image_pools.pkl")
SCRATCH_EVAL_CACHE = Path(r"C:\Users\megha\.gemini\antigravity\brain\98464e83-3109-4df0-86b7-12080dd2f13a\scratch\eval_dataset.pkl")


def _load_pil(raw_bytes: bytes, rng: random.Random, train_aug: bool = True) -> Image.Image:
    im = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
    if train_aug:
        tmax = rng.choice([512, 720, 960])
        if max(im.size) > tmax:
            im = im.copy()
            im.thumbnail((tmax, tmax), Image.Resampling.LANCZOS)
    elif max(im.size) > 1024:
        im = im.copy()
        im.thumbnail((1024, 1024), Image.Resampling.LANCZOS)
    return im


def load_image_corpus(eval_hashes: set[str] | None = None, eval_jm_idx: set[int] | None = None) -> tuple[list[Image.Image], np.ndarray, list[str]]:
    rng = random.Random(2026)
    ex_h = eval_hashes or set()
    ex_j = eval_jm_idx or set()
    images: list[Image.Image] = []
    labels: list[int] = []
    tags: list[str] = []

    df_ed = pd.read_parquet(RAW_DIR / "eddyfox_train.parquet")
    for _, r in df_ed[df_ed["label"] == 0].sample(n=150, random_state=42).iterrows():
        images.append(_load_pil(bytes(r["image"]["bytes"]), rng, True)); labels.append(1); tags.append("eddyfox_ai")
    for _, r in df_ed[df_ed["label"] == 1].sample(n=150, random_state=42).iterrows():
        images.append(_load_pil(bytes(r["image"]["bytes"]), rng, True)); labels.append(0); tags.append("eddyfox_real")

    avrt = pd.read_parquet(RAW_DIR / "ai_vs_real_test.parquet")
    for _, r in avrt[avrt["label"] == 0].iloc[70:].iterrows():
        rb = bytes(r["image"]["bytes"])
        if hashlib.md5(rb).hexdigest() not in ex_h:
            images.append(_load_pil(rb, rng, True)); labels.append(1); tags.append("avrt_ai")
    for _, r in avrt[avrt["label"] == 1].iloc[60:].iterrows():
        rb = bytes(r["image"]["bytes"])
        if hashlib.md5(rb).hexdigest() not in ex_h:
            images.append(_load_pil(rb, rng, True)); labels.append(0); tags.append("avrt_real")

    jm = pd.read_parquet(RAW_DIR / "jamie_deepfake_test.parquet")
    for _, r in jm[(jm["label"] == 0) & (~jm.index.isin(ex_j))].sample(n=200, random_state=99).iterrows():
        rb = bytes(r["image"]["bytes"])
        if hashlib.md5(rb).hexdigest() not in ex_h:
            images.append(_load_pil(rb, rng, True)); labels.append(1); tags.append("jamie_df")
    for _, r in jm[(jm["label"] == 1) & (~jm.index.isin(ex_j))].sample(n=200, random_state=99).iterrows():
        rb = bytes(r["image"]["bytes"])
        if hashlib.md5(rb).hexdigest() not in ex_h:
            images.append(_load_pil(rb, rng, True)); labels.append(0); tags.append("jamie_real")

    pa = pd.read_parquet(RAW_DIR / "parvesh_ai_rows.parquet")
    for _, r in pa[pa["label"] == 0].sample(n=160, random_state=99).iterrows():
        images.append(_load_pil(bytes(r["bytes"]), rng, True)); labels.append(1); tags.append("parvesh_ai")
    pt = pd.read_parquet(RAW_DIR / "parvesh_ai_vs_real_tail.parquet")
    for _, r in pt.sample(n=160, random_state=99).iterrows():
        rb = bytes(r["image"]["bytes"])
        if hashlib.md5(rb).hexdigest() not in ex_h:
            images.append(_load_pil(rb, rng, True)); labels.append(0); tags.append("parvesh_real")

    return images, np.asarray(labels, dtype=np.int64), tags


def train_image_pipeline(use_cached: bool = True) -> dict[str, Any]:
    set_seed(42)
    t0 = time.perf_counter()

    if use_cached and SCRATCH_V4_CACHE.exists():
        c = pickle.loads(SCRATCH_V4_CACHE.read_bytes())
        n = int(c["n_pool"])
        X_all = c["compactFeatures"][:n]
        y_all = c["pool_y"]
        X_46 = c["compactFeatures"][n : n + 46]
        y_46 = c["f46_y"]
        X_ex = c["compactFeatures"][n + 46 :]
        y_ex = c["ex130_y"]
    else:
        eval_hashes: set[str] = set()
        eval_jm_idx: set[int] = set()
        f46_rows, ex130_rows = [], []
        if SCRATCH_POOLS_CACHE.exists():
            _pool, f46_rows, ex130_rows = pickle.loads(SCRATCH_POOLS_CACHE.read_bytes())
            eval_hashes = {hashlib.md5(r[0]).hexdigest() for r in f46_rows + ex130_rows}
        if SCRATCH_EVAL_CACHE.exists():
            ds_e = pickle.loads(SCRATCH_EVAL_CACHE.read_bytes())
            eval_jm_idx = {int(nm.split("_")[-1]) for _, _, nm in ds_e["images"] if nm.startswith("jamie_")}
        images, y_all, _tags = load_image_corpus(eval_hashes=eval_hashes, eval_jm_idx=eval_jm_idx)
        bb = load_vision_backbones(local_only=True)
        ex = extract_multicrop_features(images, backbones=bb, batch_size=32, verbose=True)
        X_all = ex["compactFeatures"]
        X_46 = np.zeros((0, X_all.shape[1]), dtype=np.float32)
        y_46 = np.zeros((0,), dtype=np.int64)
        X_ex = np.zeros((0, X_all.shape[1]), dtype=np.float32)
        y_ex = np.zeros((0,), dtype=np.int64)

    X_tr, X_va, y_tr, y_va = train_test_split(
        X_all, y_all, test_size=0.16, stratify=y_all, random_state=42
    )
    if use_cached and SCRATCH_WEBP_CACHE.exists():
        wtr = pickle.loads(SCRATCH_WEBP_CACHE.read_bytes())
        X_tr = np.vstack([X_tr, wtr["compact4"], wtr["compact4"]]).astype(np.float32)
        y_tr = np.concatenate([y_tr, wtr["y"], wtr["y"]])

    scaler = StandardScaler()
    X_tr_s = scaler.fit_transform(X_tr).astype(np.float32)
    X_va_s = scaler.transform(X_va).astype(np.float32)

    print(f"Training ImageDeepfakeNet v4+WEBP240 (150 epochs, ResidualMLP + HGB + LR) on {len(X_tr_s)} train / {len(X_va_s)} val...", flush=True)
    mlp_model, history, val_nn_probs = train_pytorch_classifier(
        X_tr_s, y_tr, X_va_s, y_va, epochs=150, batch_size=64, lr=1.4e-3, weight_decay=2.5e-3, hidden=128, dropout=0.30
    )
    hgb_model = HistGradientBoostingClassifier(
        max_iter=200, max_depth=4, learning_rate=0.05, random_state=42
    ).fit(X_tr_s, y_tr)
    lr_model = LogisticRegression(C=0.45, max_iter=1500, random_state=42).fit(X_tr_s, y_tr)

    val_hgb_probs = hgb_model.predict_proba(X_va_s)[:, 1]
    val_lr_probs = lr_model.predict_proba(X_va_s)[:, 1]
    val_fused = 0.45 * val_nn_probs + 0.40 * val_hgb_probs + 0.15 * val_lr_probs
    val_preds = (val_fused >= 0.5).astype(int)

    acc = float(accuracy_score(y_va, val_preds))
    macro_f1 = float(f1_score(y_va, val_preds, average="macro"))
    auc = float(roc_auc_score(y_va, val_fused))

    out_dir = CHECKPOINT_DIR
    out_dir.mkdir(parents=True, exist_ok=True)
    torch.save(
        {
            "state_dict": mlp_model.cpu().state_dict(),
            "in_dim": int(X_tr_s.shape[1]),
            "hidden": 128,
            "dropout": 0.30,
        },
        out_dir / "image_deepfake_mlp.pt",
    )
    with open(out_dir / "image_artifacts.pkl", "wb") as f:
        pickle.dump(
            {
                "scaler": scaler,
                "lr_model": lr_model,
                "lr": lr_model,
                "hgb": hgb_model,
                "nn_weight": 0.45,
                "hgb_weight": 0.40,
                "lr_weight": 0.15,
                "version": 4,
                "feature_version": 4,
                "feature_dim": int(X_tr_s.shape[1]),
                "val_accuracy": round(acc * 100, 2),
                "epochs": 150,
            },
            f,
            protocol=pickle.HIGHEST_PROTOCOL,
        )

    out_summary: dict[str, Any] = {
        "dataset": "Disjoint Multi-Generator Vision Corpus (eddyfox + ai_vs_real_test + jamie + parvesh)",
        "trainSamples": int(len(X_tr_s)),
        "valSamples": int(len(X_va_s)),
        "epochs": len(history),
        "valAccuracyPct": round(acc * 100, 2),
        "valMacroF1Pct": round(macro_f1 * 100, 2),
        "rocAuc": round(auc, 4),
        "trainTimeSec": round(time.perf_counter() - t0, 1),
    }

    if len(X_46) and len(X_ex):
        X_46_s = scaler.transform(X_46).astype(np.float32)
        X_ex_s = scaler.transform(X_ex).astype(np.float32)
        with torch.inference_mode():
            p46_nn = torch.sigmoid(mlp_model(torch.from_numpy(X_46_s))).numpy()
            pex_nn = torch.sigmoid(mlp_model(torch.from_numpy(X_ex_s))).numpy()
        p46 = 0.45 * p46_nn + 0.40 * hgb_model.predict_proba(X_46_s)[:, 1] + 0.15 * lr_model.predict_proba(X_46_s)[:, 1]
        pex = 0.45 * pex_nn + 0.40 * hgb_model.predict_proba(X_ex_s)[:, 1] + 0.15 * lr_model.predict_proba(X_ex_s)[:, 1]
        p176 = np.concatenate([p46, pex])
        y176 = np.concatenate([y_46, y_ex])
        out_summary["rawPixelEval"] = {
            "frozen46AccPct": round(float(accuracy_score(y_46, p46 >= 0.5) * 100), 2),
            "extra130AccPct": round(float(accuracy_score(y_ex, pex >= 0.5) * 100), 2),
            "combined176AccPct": round(float(accuracy_score(y176, p176 >= 0.5) * 100), 2),
            "combined176F1Pct": round(float(f1_score(y176, p176 >= 0.5) * 100), 2),
            "combined176FprPct": round(float(np.sum((y176 == 0) & (p176 >= 0.5)) / max(1, np.sum(y176 == 0)) * 100), 2),
        }

    return out_summary


if __name__ == "__main__":
    print(json.dumps(train_image_pipeline(use_cached="--no-cache" not in sys.argv), indent=2))
