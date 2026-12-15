"""
Shared Multi-Backbone, Multi-Crop Vision Feature & Calibration Extractor.
Combines 4 complementary HuggingFace ViT / Swin / SigLIP forensic detectors
across both Full Frame and Primary Face / Center Detail crops plus 24-dim
SRM / JPEG-ELA / 2D-FFT physics features so training and live inference stay identical.
"""

from __future__ import annotations

import os
import threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any

os.environ.setdefault("USE_TF", "0")
os.environ.setdefault("USE_TORCH", "1")
os.environ.setdefault("TF_ENABLE_ONEDNN_OPTS", "0")

import cv2
import numpy as np
import torch
from PIL import Image

from backend.ml.neural_arch import extract_focus_crop, extract_image_spectral_features, get_haar_face_cascade

VISION_REPOS: tuple[tuple[str, str], ...] = (
    ("haywood", "haywoodsloan/ai-image-detector-deploy"),
    ("dima_df", "dima806/deepfake_vs_real_image_detection"),
    ("smogy", "Smogy/SMOGY-Ai-images-detector"),
    ("ateeqq", "Ateeqq/ai-vs-human-image-detector"),
)

_VISION_LOCK = threading.Lock()
_VISION_EXEC_LOCK = threading.Lock()
_LOADED_BACKBONES: list[tuple[str, str, Any, Any, list[int]]] | None = None
_SPECTRAL_CORE_IDX = [0, 1, 2, 3, 4, 5, 6, 7, 14, 15, 21, 22]
_QINT8_BACKBONES = {"haywood", "smogy", "ateeqq"}


def resolve_ai_label_indices(id2label: dict[Any, str], default_idx: int = 0) -> list[int]:
    indices = [
        int(raw_k)
        for raw_k, lbl in id2label.items()
        if any(tok in str(lbl).lower() for tok in ("deepfake", "fake", "spoof", "artificial"))
        or str(lbl).lower().strip() in ("ai", "ai-generated")
        or "ai-generated" in str(lbl).lower()
    ]
    return indices if indices else [default_idx]


def _hf_repo_cached(repo_id: str) -> bool:
    hf_home = Path(os.environ.get("HF_HOME", Path.home() / ".cache" / "huggingface"))
    hub_dir = Path(os.environ.get("HF_HUB_CACHE", hf_home / "hub"))
    snap_dir = hub_dir / f"models--{repo_id.replace('/', '--')}" / "snapshots"
    return snap_dir.exists() and any(snap_dir.iterdir())


def _has_torchvision() -> bool:
    try:
        import torchvision  # noqa: F401
        return True
    except Exception:
        return False


def load_vision_backbones(local_only: bool = True) -> list[tuple[str, str, Any, Any, list[int]]]:
    global _LOADED_BACKBONES
    if _LOADED_BACKBONES is not None:
        return _LOADED_BACKBONES
    with _VISION_LOCK:
        if _LOADED_BACKBONES is not None:
            return _LOADED_BACKBONES
        if local_only and not any(_hf_repo_cached(repo) for _, repo in VISION_REPOS):
            _LOADED_BACKBONES = []
            return _LOADED_BACKBONES
        from transformers import AutoImageProcessor, AutoModelForImageClassification

        use_fast = _has_torchvision()
        loaded: list[tuple[str, str, Any, Any, list[int]]] = []
        for short_name, repo in VISION_REPOS:
            try:
                if local_only and not _hf_repo_cached(repo):
                    continue
                proc = AutoImageProcessor.from_pretrained(repo, local_files_only=local_only, use_fast=use_fast)
                mod = AutoModelForImageClassification.from_pretrained(repo, local_files_only=local_only).eval()
                mod.config.output_hidden_states = False
                if short_name in _QINT8_BACKBONES:
                    try:
                        import warnings
                        with warnings.catch_warnings():
                            warnings.simplefilter("ignore")
                            mod = torch.ao.quantization.quantize_dynamic(
                                mod, {torch.nn.Linear}, dtype=torch.qint8
                            ).eval()
                    except Exception:
                        pass
                ai_indices = resolve_ai_label_indices(mod.config.id2label, default_idx=0)
                loaded.append((short_name, repo, proc, mod, ai_indices))
            except Exception:
                continue
        _LOADED_BACKBONES = loaded
        return _LOADED_BACKBONES


def build_compact_vision_features(
    per_model_scores: list[dict[str, dict[str, float]]],
    logits_and_probs: np.ndarray,
    spectral: np.ndarray,
    crop_has_face: list[bool],
) -> np.ndarray:
    """
    Assemble 42 domain-invariant features combining all 4 vision detectors (full + focus crop),
    face-aware gating & cross-backbone consensus, and 12 key ELA/2D-FFT/RGB-correlation cues.
    Intentionally excludes raw high-dim ViT semantics so classifiers never overfit background topics.
    """
    n = len(per_model_scores)
    extra = np.zeros((n, 6), dtype=np.float32)
    for i, (pms, has_f) in enumerate(zip(per_model_scores, crop_has_face)):
        hw = pms.get("haywood", {"fullProb": 0.5, "focusProb": 0.5})
        dd = pms.get("dima_df", {"fullProb": 0.5, "focusProb": 0.5})
        sm = pms.get("smogy", {"fullProb": 0.5, "focusProb": 0.5})
        at = pms.get("ateeqq", {"fullProb": 0.5, "focusProb": 0.5})

        hw_f, hw_c = float(hw["fullProb"]), float(hw["focusProb"])
        dd_f = float(dd["fullProb"])
        sm_c = float(sm["focusProb"])
        at_f, at_c = float(at["fullProb"]), float(at["focusProb"])

        hw_mn = 0.5 * (hw_f + hw_c)
        at_mn = 0.5 * (at_f + at_c)
        hw_eff = hw_c if has_f else hw_mn
        at_eff = at_c if has_f else at_mn
        dual_agree = min(hw_c, sm_c)
        tri_geo = float((max(1e-4, hw_c) * max(1e-4, sm_c) * max(1e-4, at_c)) ** (1.0 / 3.0))
        specialist_env = max(hw_mn, dd_f)

        extra[i] = [
            1.0 if has_f else 0.0,
            hw_eff,
            at_eff,
            dual_agree,
            tri_geo,
            specialist_env,
        ]

    spec_core = spectral[:, _SPECTRAL_CORE_IDX].astype(np.float32)
    return np.hstack([logits_and_probs, extra, spec_core]).astype(np.float32)


def extract_multicrop_features(
    pil_images: list[Image.Image],
    backbones: list[tuple[str, str, Any, Any, list[int]]] | None = None,
    batch_size: int = 16,
    verbose: bool = False,
    precomputed_spectral: list[np.ndarray] | None = None,
    precomputed_crops: list[tuple[Image.Image, bool]] | None = None,
) -> dict[str, Any]:
    """
    For each image, extract BOTH Full Frame and Primary Face / Center Detail Crop,
    evaluate all 4 Dream Team backbones (`haywood`, `dima_df`, `smogy`, `ateeqq`), and return:
      - `logitsAndProbs`: shape (N, 24) calibrated probability + logit signals
      - `compactFeatures`: shape (N, 42) domain-invariant features (no leaky semantic SVD!)
      - `spectral`: shape (N, 24) physics/SRM/2D-FFT features
      - `perModelScores`: list[dict[short_name, dict[str, float]]] for explainable per-detector proofs
      - `cropHasFace`: list[bool]
    """
    bb = backbones if backbones is not None else load_vision_backbones(local_only=True)
    n = len(pil_images)
    full_list: list[Image.Image] = [im.convert("RGB") for im in pil_images]
    crop_list: list[Image.Image] = []
    crop_has_face: list[bool] = []

    if precomputed_crops is not None and len(precomputed_crops) == n:
        for c_im, has_face in precomputed_crops:
            crop_list.append(c_im)
            crop_has_face.append(has_face)
    else:
        face_cascade = get_haar_face_cascade()
        for rgb in full_list:
            c_im, has_face = extract_focus_crop(rgb, face_cascade=face_cascade)
            crop_list.append(c_im)
            crop_has_face.append(has_face)

    if precomputed_spectral is not None and len(precomputed_spectral) == n:
        spec_mat = np.vstack(precomputed_spectral).astype(np.float32)
    else:
        spec_mat = np.vstack([extract_image_spectral_features(im) for im in full_list]).astype(np.float32)

    def _eval_backbone(bb_item: tuple[str, str, Any, Any, list[int]]):
        short_name, _repo, proc, mod, ai_indices = bb_item
        num_labels = int(getattr(mod.config, "num_labels", 2) or 2)
        real_indices = [idx for idx in range(num_labels) if idx not in ai_indices]
        if not real_indices:
            real_indices = [0 if 0 not in ai_indices else 1]

        probs_full_all: list[float] = []
        probs_crop_all: list[float] = []
        ldiff_full_all: list[float] = []
        ldiff_crop_all: list[float] = []
        bb_scores: list[dict[str, float]] = []

        for start in range(0, n, batch_size):
            end = min(n, start + batch_size)
            batch_pairs = full_list[start:end] + crop_list[start:end]
            m = end - start
            inp = proc(images=batch_pairs, return_tensors="pt")
            with torch.inference_mode():
                out = mod(**inp)
                logits = out.logits.cpu()
                probs = torch.softmax(logits, dim=-1).numpy()
            if verbose:
                print(f"  [{short_name}] processed {end}/{n}", flush=True)

            for k in range(m):
                pf = float(np.sum(probs[k, ai_indices]))
                pc = float(np.sum(probs[m + k, ai_indices]))
                ai_lf = float(torch.max(logits[k, ai_indices]).item())
                re_lf = float(torch.max(logits[k, real_indices]).item())
                ai_lc = float(torch.max(logits[m + k, ai_indices]).item())
                re_lc = float(torch.max(logits[m + k, real_indices]).item())

                probs_full_all.append(pf)
                probs_crop_all.append(pc)
                ldiff_full_all.append(max(-10.0, min(10.0, ai_lf - re_lf)))
                ldiff_crop_all.append(max(-10.0, min(10.0, ai_lc - re_lc)))
                bb_scores.append(
                    {
                        "fullProb": round(pf, 4),
                        "focusProb": round(pc, 4),
                        "peakProb": round(max(pf, pc), 4),
                    }
                )

        pf_arr = np.asarray(probs_full_all, dtype=np.float32)
        pc_arr = np.asarray(probs_crop_all, dtype=np.float32)
        max_arr = np.maximum(pf_arr, pc_arr)
        mean_arr = (pf_arr + pc_arr) * 0.5
        lf_arr = np.asarray(ldiff_full_all, dtype=np.float32) / 5.0
        lc_arr = np.asarray(ldiff_crop_all, dtype=np.float32) / 5.0
        return short_name, bb_scores, np.column_stack([pf_arr, pc_arr, max_arr, mean_arr, lf_arr, lc_arr])

    logit_blocks: list[np.ndarray] = []
    per_model_scores: list[dict[str, dict[str, float]]] = [{} for _ in range(n)]

    # Run small live batches (single image / video keyframes) in parallel threads with 2 OpenMP threads per model (~2.1s vs ~4.5s)
    if n <= 6 and len(bb) >= 2:
        with _VISION_EXEC_LOCK:
            prev_threads = torch.get_num_threads()
            try:
                if prev_threads > 2:
                    torch.set_num_threads(2)
                with ThreadPoolExecutor(max_workers=min(4, len(bb))) as pool:
                    results_bb = list(pool.map(_eval_backbone, bb))
            finally:
                torch.set_num_threads(prev_threads)
    else:
        results_bb = [_eval_backbone(bb_item) for bb_item in bb]

    for short_name, bb_scores, block in results_bb:
        logit_blocks.append(block)
        for idx_g, sc_dict in enumerate(bb_scores):
            per_model_scores[idx_g][short_name] = sc_dict

    logits_and_probs = np.hstack(logit_blocks).astype(np.float32) if logit_blocks else np.zeros((n, 0), dtype=np.float32)
    compact_features = build_compact_vision_features(per_model_scores, logits_and_probs, spec_mat, crop_has_face)
    return {
        "logitsAndProbs": logits_and_probs,
        "compactFeatures": compact_features,
        "spectral": spec_mat,
        "perModelScores": per_model_scores,
        "cropHasFace": crop_has_face,
    }
