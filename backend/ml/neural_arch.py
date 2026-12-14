"""
Shared PyTorch neural network architecture and URL lexical feature extractors
shared cleanly across offline training (train_models.py) and live inference engines.
"""

from __future__ import annotations

import io
import math
import re
import threading
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

import cv2
import numpy as np
from PIL import ExifTags, Image
from scipy.fft import dct  # type: ignore[import-untyped]
import torch
import torch.nn as nn

CHECKPOINT_DIR = Path(__file__).resolve().parent.parent / "checkpoints"

SUSPICIOUS_TLDS = {
    "xyz", "top", "click", "tk", "ml", "ga", "cf", "gq",
    "buzz", "work", "cfd", "icu", "monster", "support", "info", "shop", "online", "cc",
}

BRAND_OR_SCAM_WORDS = (
    "sbi", "hdfc", "rbi", "jio", "airtel", "aadhaar", "pan", "kyc", "otp",
    "upi", "free", "5g", "yojana", "recharge", "cashback", "verify", "login",
    "claim", "bonus", "prize", "refund", "ladki", "sebi", "trai",
)


class ResidualMLP(nn.Module):
    """Multi-layer PyTorch Neural Classifier with BatchNorm, GELU, and residual skip."""

    def __init__(self, in_dim: int, hidden: int = 256, dropout: float = 0.25) -> None:
        super().__init__()
        self.proj = nn.Sequential(
            nn.Linear(in_dim, hidden),
            nn.BatchNorm1d(hidden),
            nn.GELU(),
            nn.Dropout(dropout),
        )
        self.res_block = nn.Sequential(
            nn.Linear(hidden, hidden),
            nn.BatchNorm1d(hidden),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(hidden, hidden),
            nn.BatchNorm1d(hidden),
        )
        self.head = nn.Sequential(
            nn.GELU(),
            nn.Linear(hidden, 64),
            nn.GELU(),
            nn.Dropout(dropout * 0.6),
            nn.Linear(64, 1),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        h = self.proj(x)
        h = h + self.res_block(h)
        return self.head(h).squeeze(-1)


def _make_divisible(v: float, divisor: int = 8) -> int:
    new_v = max(divisor, int(v + divisor / 2) // divisor * divisor)
    if new_v < 0.9 * v:
        new_v += divisor
    return new_v


class _ConvBNAct(nn.Sequential):
    """Pure-PyTorch Conv2d + BatchNorm2d(eps=0.001, momentum=0.01) + activation matching torchvision MobileNetV3."""

    def __init__(
        self,
        in_c: int,
        out_c: int,
        k: int = 3,
        s: int = 1,
        groups: int = 1,
        act: nn.Module | None = None,
    ) -> None:
        layers: list[nn.Module] = [
            nn.Conv2d(in_c, out_c, k, stride=s, padding=(k - 1) // 2, groups=groups, bias=False),
            nn.BatchNorm2d(out_c, eps=0.001, momentum=0.01),
        ]
        if act is not None:
            layers.append(act)
        super().__init__(*layers)


class _SqueezeExcite(nn.Module):
    def __init__(self, in_c: int) -> None:
        super().__init__()
        sq_c = _make_divisible(in_c // 4, 8)
        self.avgpool = nn.AdaptiveAvgPool2d(1)
        self.fc1 = nn.Conv2d(in_c, sq_c, 1)
        self.fc2 = nn.Conv2d(sq_c, in_c, 1)
        self.activation = nn.ReLU()
        self.scale_activation = nn.Hardsigmoid()

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        scale = self.fc2(self.activation(self.fc1(self.avgpool(x))))
        return x * self.scale_activation(scale)


class _InvertedResidual(nn.Module):
    def __init__(self, in_c: int, exp_c: int, out_c: int, k: int, s: int, use_se: bool, nl: str) -> None:
        super().__init__()
        self.use_res_connect = s == 1 and in_c == out_c
        act = (lambda: nn.Hardswish()) if nl == "HS" else (lambda: nn.ReLU(inplace=True))
        layers: list[nn.Module] = []
        if exp_c != in_c:
            layers.append(_ConvBNAct(in_c, exp_c, k=1, s=1, act=act()))
        layers.append(_ConvBNAct(exp_c, exp_c, k=k, s=s, groups=exp_c, act=act()))
        if use_se:
            layers.append(_SqueezeExcite(exp_c))
        layers.append(_ConvBNAct(exp_c, out_c, k=1, s=1, act=None))
        self.block = nn.Sequential(*layers)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        out = self.block(x)
        return x + out if self.use_res_connect else out


def build_mobilenet_v3_large_stem() -> nn.Sequential:
    """Construct exact torchvision-compatible MobileNetV3-Large features stem without importing torchvision."""
    cfgs = [
        (16, 16, 16, 3, 1, False, "RE"),
        (16, 64, 24, 3, 2, False, "RE"),
        (24, 72, 24, 3, 1, False, "RE"),
        (24, 72, 40, 5, 2, True, "RE"),
        (40, 120, 40, 5, 1, True, "RE"),
        (40, 120, 40, 5, 1, True, "RE"),
        (40, 240, 80, 3, 2, False, "HS"),
        (80, 200, 80, 3, 1, False, "HS"),
        (80, 184, 80, 3, 1, False, "HS"),
        (80, 184, 80, 3, 1, False, "HS"),
        (80, 480, 112, 3, 1, True, "HS"),
        (112, 672, 112, 3, 1, True, "HS"),
        (112, 672, 160, 5, 2, True, "HS"),
        (160, 960, 160, 5, 1, True, "HS"),
        (160, 960, 160, 5, 1, True, "HS"),
    ]
    mods: list[nn.Module] = [_ConvBNAct(3, 16, k=3, s=2, act=nn.Hardswish())]
    for in_c, exp_c, out_c, k, s, use_se, nl in cfgs:
        mods.append(_InvertedResidual(in_c, exp_c, out_c, k, s, use_se, nl))
    mods.append(_ConvBNAct(160, 960, k=1, s=1, act=nn.Hardswish()))
    return nn.Sequential(*mods)


class ImageLiteMobileNetNet(nn.Module):
    """Compact Dual-Crop + Spectral Image Deepfake Classifier (<10MB FP16 checkpoint, Render 512MB safe)."""

    def __init__(self, spec_dim: int = 24) -> None:
        super().__init__()
        self.backbone = build_mobilenet_v3_large_stem()
        self.avgpool = nn.AdaptiveAvgPool2d(1)
        self.head = nn.Sequential(
            nn.LayerNorm(960 * 4 + spec_dim),
            nn.Dropout(0.35),
            nn.Linear(960 * 4 + spec_dim, 256),
            nn.GELU(),
            nn.Dropout(0.25),
            nn.Linear(256, 1),
        )

    def forward_sequential(self, full_norm: torch.Tensor, crop_norm: torch.Tensor, spec_scaled: torch.Tensor) -> torch.Tensor:
        """Run full-frame and focus-crop sequentially to halve peak activation RAM on Render 512MB tier."""
        f1 = self.backbone(full_norm)
        z1 = torch.cat([torch.flatten(self.avgpool(f1), 1), torch.flatten(nn.functional.adaptive_max_pool2d(f1, 1), 1)], dim=1)
        del f1
        f2 = self.backbone(crop_norm)
        z2 = torch.cat([torch.flatten(self.avgpool(f2), 1), torch.flatten(nn.functional.adaptive_max_pool2d(f2, 1), 1)], dim=1)
        del f2
        return self.head(torch.cat([z1, z2, spec_scaled], dim=1)).squeeze(-1)

    def forward(self, full_norm: torch.Tensor, crop_norm: torch.Tensor, spec_scaled: torch.Tensor) -> torch.Tensor:
        return self.forward_sequential(full_norm, crop_norm, spec_scaled)


def extract_url_lexical_features(url: str) -> list[float]:
    """Compute the 16 lexical, structural, and entropy features used by PhishingURLNet."""
    cand = url.strip()
    if not re.match(r"^https?://", cand, re.I):
        cand = f"https://{cand}"
    parsed = urlparse(cand)
    host = (parsed.hostname or "").lower()
    path_q = f"{parsed.path}?{parsed.query}".lower()
    tld = host.rsplit(".", 1)[-1] if "." in host else ""

    digits = sum(c.isdigit() for c in cand)
    letters = sum(c.isalpha() for c in cand)
    specials = len(cand) - digits - letters
    is_ip = 1.0 if re.match(r"^\d{1,3}(\.\d{1,3}){3}$", host) else 0.0
    is_https = 1.0 if parsed.scheme == "https" else 0.0
    has_puny = 1.0 if "xn--" in host else 0.0
    tld_susp = 1.0 if tld in SUSPICIOUS_TLDS else 0.0
    tld_gov = 1.0 if host.endswith((".gov.in", ".nic.in", ".edu", ".ac.in", ".gov")) else 0.0
    brand_hits = sum(1 for kw in BRAND_OR_SCAM_WORDS if kw in host or kw in path_q)

    probs = [cand.count(ch) / max(1, len(cand)) for ch in set(cand)]
    entropy = -sum(p * math.log2(p) for p in probs if p > 0)

    return [
        min(1.0, len(cand) / 140.0),
        min(1.0, len(host) / 60.0),
        is_ip,
        is_https,
        has_puny,
        tld_susp,
        tld_gov,
        min(1.0, host.count(".") / 5.0),
        min(1.0, host.count("-") / 5.0),
        min(1.0, digits / max(1, len(cand))),
        min(1.0, specials / max(1, len(cand))),
        min(1.0, brand_hits / 4.0),
        min(1.0, entropy / 5.5),
        min(1.0, len(parsed.path) / 60.0),
        1.0 if parsed.query else 0.0,
        1.0 if "@" in cand else 0.0,
    ]


def extract_audio_dsp_features(samples: np.ndarray, sr: int = 16000) -> np.ndarray:
    """
    Extract 88-dim multi-resolution acoustic & vocoder artifact features:
      - 24 LFCC (Linear Frequency Cepstral Coefficients) mean & std (high-freq codec cues)
      - 24 Delta-LFCC std (temporal spectral transition dynamics)
      - 4 Subband power ratios (0-1k, 1-3k, 3-5k, 5-8k Hz) mean & std
      - Spectral flatness mean/std, ZCR mean/std, spectral flux mean/std,
        noise-floor percentile & RMS dynamic variance.
    """
    arr = np.asarray(samples, dtype=np.float32)
    peak = float(np.max(np.abs(arr))) + 1e-6
    arr = arr / peak

    n_fft = 512
    hop = 256
    win = np.hanning(n_fft).astype(np.float32)
    frames = []
    zcrs = []
    rms = []
    for start in range(0, max(1, len(arr) - n_fft + 1), hop):
        seg = arr[start : start + n_fft]
        if len(seg) < n_fft:
            break
        rms.append(float(np.sqrt(np.mean(seg ** 2) + 1e-12)))
        zcrs.append(float(np.mean(np.abs(np.diff(np.signbit(seg))))))
        mag = np.abs(np.fft.rfft(seg * win)) + 1e-7
        frames.append(mag)
        if len(frames) >= 240:
            break

    if not frames:
        return np.zeros(88, dtype=np.float32)

    spec = np.asarray(frames, dtype=np.float32)
    log_spec = np.log(spec + 1e-6)
    dct_mat = np.asarray(dct(log_spec, type=2, axis=1, norm="ortho"), dtype=np.float32)
    lfcc = dct_mat[:, :24]
    dlfcc = np.diff(lfcc, axis=0) if len(lfcc) > 1 else np.zeros_like(lfcc)

    pow_spec = spec ** 2
    b1 = np.mean(pow_spec[:, 1:32], axis=1) + 1e-9
    b2 = np.mean(pow_spec[:, 32:96], axis=1) + 1e-9
    b3 = np.mean(pow_spec[:, 96:160], axis=1) + 1e-9
    b4 = np.mean(pow_spec[:, 160:], axis=1) + 1e-9
    tot = b1 + b2 + b3 + b4
    ratios = np.stack([b1 / tot, b2 / tot, b3 / tot, b4 / tot], axis=1)

    rms_arr = np.asarray(rms, dtype=np.float32)
    silence_thresh = float(np.percentile(rms_arr, 15))
    flat = np.exp(np.mean(log_spec, axis=1)) / (np.mean(spec, axis=1) + 1e-8)
    flux = np.mean(np.abs(np.diff(log_spec, axis=0)), axis=1) if len(log_spec) > 1 else np.zeros(1)

    return np.concatenate(
        [
            lfcc.mean(0),
            lfcc.std(0),
            dlfcc.std(0),
            ratios.mean(0),
            ratios.std(0),
            [
                float(np.mean(flat)),
                float(np.std(flat)),
                float(np.mean(zcrs)),
                float(np.std(zcrs)),
                float(np.mean(flux)),
                float(np.std(flux)),
                silence_thresh,
                float(np.std(rms_arr)),
            ],
        ]
    ).astype(np.float32)


_AI_META_SIGNATURES = (
    "midjourney",
    "dall-e",
    "dalle",
    "stable diffusion",
    "automatic1111",
    "comfyui",
    "invokeai",
    "adobe firefly",
    "firefly",
    "imagen",
    "synthid",
    "c2pa",
    "chatgpt",
    "openai",
    "ideogram",
    "flux",
    "leonardo.ai",
    "playground ai",
    "bing image creator",
    "gemini",
)

_CAMERA_MAKES = (
    "canon",
    "nikon",
    "sony",
    "fujifilm",
    "leica",
    "olympus",
    "panasonic",
    "apple",
    "samsung",
    "google",
    "oneplus",
    "xiaomi",
    "redmi",
    "vivo",
    "oppo",
    "realme",
    "hasselblad",
    "pentax",
    "motorola",
    "nothing",
)


def extract_image_metadata_signals(
    pil_img: Image.Image,
    raw_bytes: bytes | None = None,
) -> dict[str, Any]:
    """Inspect EXIF camera hardware tags, XMP strings, and PNG chunks for real camera vs AI provenance."""
    exif_map: dict[str, str] = {}
    try:
        exif = pil_img.getexif()
        if exif:
            for k, v in exif.items():
                tag = str(ExifTags.TAGS.get(k, k))
                if v is not None:
                    exif_map[tag] = str(v)[:140]
    except Exception:
        pass

    text_chunks: list[str] = []
    for k, v in (pil_img.info or {}).items():
        if isinstance(v, (str, bytes)):
            val = v.decode("utf-8", "ignore") if isinstance(v, bytes) else v
            text_chunks.append(f"{k}: {val[:240]}")

    raw_header_txt = ""
    if raw_bytes:
        raw_header_txt = raw_bytes[:16384].decode("latin-1", errors="ignore").lower()

    combo_lower = (
        " ".join(f"{k} {v}" for k, v in exif_map.items())
        + " "
        + " ".join(text_chunks)
        + " "
        + raw_header_txt
    ).lower()

    ai_tags = [sig for sig in _AI_META_SIGNATURES if sig in combo_lower]
    make = exif_map.get("Make", "").strip()
    model = exif_map.get("Model", "").strip()
    software = exif_map.get("Software", "").strip()
    has_exposure = any(k in exif_map for k in ("ExposureTime", "ISOSpeedRatings", "FNumber", "FocalLength", "DateTimeOriginal"))
    has_camera_make = any(cm in make.lower() or cm in model.lower() for cm in _CAMERA_MAKES)
    has_camera_exif = bool((make or model) and (has_camera_make or has_exposure) and not ai_tags)

    return {
        "hasCameraExif": has_camera_exif,
        "cameraLabel": " ".join(x for x in (make, model) if x).strip()[:64] or None,
        "software": software[:64] or None,
        "aiGeneratorTags": ai_tags[:4],
        "exifTagCount": len(exif_map),
    }


_HAAR_LOCK = threading.Lock()
_HAAR_FACE_CASCADE: Any = None


def get_haar_face_cascade() -> Any:
    """Lazily load and cache OpenCV's frontal face Haar cascade without import-time cv2 failures."""
    global _HAAR_FACE_CASCADE
    if _HAAR_FACE_CASCADE is not None:
        return _HAAR_FACE_CASCADE

    with _HAAR_LOCK:
        if _HAAR_FACE_CASCADE is not None:
            return _HAAR_FACE_CASCADE

        cascade_cls = getattr(cv2, "CascadeClassifier", None)
        if cascade_cls is None:
            raise RuntimeError(
                f"OpenCV installation ({getattr(cv2, '__file__', 'unknown')}) lacks cv2.CascadeClassifier."
            )

        candidate_dirs: list[Path] = []
        cv2_data = getattr(cv2, "data", None)
        haar_dir = getattr(cv2_data, "haarcascades", None)
        if haar_dir:
            candidate_dirs.append(Path(str(haar_dir)))

        cv2_file = getattr(cv2, "__file__", None)
        if cv2_file:
            pkg_dir = Path(cv2_file).resolve().parent
            candidate_dirs.extend([pkg_dir / "data", pkg_dir.parent / "cv2" / "data"])

        xml_path: Path | None = None
        for directory in candidate_dirs:
            probe = directory / "haarcascade_frontalface_default.xml"
            if probe.is_file():
                xml_path = probe
                break

        if xml_path is None:
            raise FileNotFoundError(
                "OpenCV Haar cascade XML 'haarcascade_frontalface_default.xml' not found in "
                + ", ".join(str(d) for d in candidate_dirs)
            )

        cascade = cascade_cls(str(xml_path))
        if cascade.empty():
            raise RuntimeError(f"Failed to load OpenCV Haar cascade from {xml_path}")

        _HAAR_FACE_CASCADE = cascade
        return _HAAR_FACE_CASCADE


def extract_focus_crop(pil_img: Image.Image, face_cascade: Any | None = None) -> tuple[Image.Image, bool]:
    """
    Extract the highest-signal region for forensic inspection:
      - Largest frontal face (+24% margin) when detected, preventing 224px downsampling loss.
      - Otherwise a 58% center detail crop so scene textures & lighting cues remain crisp.
    """
    rgb_im = pil_img.convert("RGB")
    w, h = rgb_im.size
    if w < 120 or h < 120:
        return rgb_im, False

    if face_cascade is not None:
        arr_bgr = cv2.cvtColor(np.asarray(rgb_im), cv2.COLOR_RGB2BGR)
        gray = cv2.cvtColor(arr_bgr, cv2.COLOR_BGR2GRAY)
        min_side = max(48, min(w, h) // 10)
        faces = face_cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(min_side, min_side))
        if len(faces) > 0:
            fx, fy, fw, fh = max(faces, key=lambda b: int(b[2]) * int(b[3]))
            pad_x = int(fw * 0.24)
            pad_y = int(fh * 0.24)
            x0, y0 = max(0, int(fx) - pad_x), max(0, int(fy) - pad_y)
            x1, y1 = min(w, int(fx) + int(fw) + pad_x), min(h, int(fy) + int(fh) + pad_y)
            if (x1 - x0) >= 48 and (y1 - y0) >= 48:
                return rgb_im.crop((x0, y0, x1, y1)), True

    cw, ch = int(w * 0.58), int(h * 0.58)
    x0 = (w - cw) // 2
    y0 = (h - ch) // 2
    return rgb_im.crop((x0, y0, x0 + cw, y0 + ch)), False


def extract_image_spectral_features(pil_img: Image.Image) -> np.ndarray:
    """
    Extract 24-dim resolution-normalized spatial, chrominance, JPEG-ELA,
    SRM noise-residual, RGB Bayer correlation, and 2D-FFT spectral features.
    """
    rgb_im = pil_img.convert("RGB").resize((256, 256), Image.Resampling.BILINEAR)
    arr_u8 = np.asarray(rgb_im, dtype=np.uint8)
    arr_orig = arr_u8.astype(np.float32)

    buf = io.BytesIO()
    rgb_im.save(buf, format="JPEG", quality=90)
    buf.seek(0)
    arr_recomp = np.asarray(Image.open(buf).convert("RGB"), dtype=np.float32)
    diff = np.abs(arr_orig - arr_recomp)
    ela_mean = float(np.mean(diff))
    ela_p99 = float(np.percentile(diff, 99))

    ycc = cv2.cvtColor(arr_u8, cv2.COLOR_RGB2YCrCb)
    y_u8, cb_u8, cr_u8 = ycc[:, :, 0], ycc[:, :, 1], ycc[:, :, 2]
    lap_y = float(cv2.Laplacian(y_u8, cv2.CV_64F).var())
    lap_cb = float(cv2.Laplacian(cb_u8, cv2.CV_64F).var())
    lap_cr = float(cv2.Laplacian(cr_u8, cv2.CV_64F).var())

    # 8x8 block ELA & noise IQR disparity
    lap_map = np.abs(cv2.Laplacian(y_u8, cv2.CV_64F))
    b_ela: list[float] = []
    b_noise: list[float] = []
    for r in range(0, 256, 32):
        for c in range(0, 256, 32):
            b_ela.append(float(np.mean(diff[r : r + 32, c : c + 32])))
            b_noise.append(float(np.mean(lap_map[r : r + 32, c : c + 32])))
    e_arr = np.asarray(b_ela, dtype=np.float32)
    n_arr = np.asarray(b_noise, dtype=np.float32)
    ela_disp = float(np.max(np.abs(e_arr - float(np.median(e_arr)))) / (float(np.percentile(e_arr, 75)) - float(np.percentile(e_arr, 25)) + 0.6))
    noise_disp = float(np.max(np.abs(n_arr - float(np.median(n_arr)))) / (float(np.percentile(n_arr, 75)) - float(np.percentile(n_arr, 25)) + 2.0))
    patch_std_iqr = float(np.percentile(n_arr, 75) - np.percentile(n_arr, 25)) / (float(np.median(n_arr)) + 1.0)

    # 2D FFT azimuthal radial spectrum bands + power-law spectral slope
    gray = y_u8.astype(np.float32)
    f_mag = np.abs(np.fft.fftshift(np.fft.fft2(gray)))
    yy, xx = np.ogrid[:256, :256]
    rad = np.sqrt((xx - 128) ** 2 + (yy - 128) ** 2) / 128.0
    total_e = float(f_mag.sum()) + 1e-9
    b0 = float(f_mag[(rad >= 0.02) & (rad < 0.15)].sum()) / total_e
    b1 = float(f_mag[(rad >= 0.15) & (rad < 0.35)].sum()) / total_e
    b2 = float(f_mag[(rad >= 0.35) & (rad < 0.55)].sum()) / total_e
    b3 = float(f_mag[(rad >= 0.55) & (rad < 0.78)].sum()) / total_e
    b4 = float(f_mag[(rad >= 0.78)].sum()) / total_e
    hf_ratio = float(f_mag[rad >= 0.45].sum()) / total_e
    hf_edge = float(f_mag[rad >= 0.75].sum()) / (float(f_mag[(rad >= 0.20) & (rad < 0.45)].sum()) + 1e-9)
    fft_slope = math.log((b3 + b4 + 1e-6) / (b0 + b1 + 1e-6))

    # SRM Steganalysis high-pass camera residual filters + RGB cross-channel residual correlation
    srm_k1 = np.array([[-1, 2, -1], [2, -4, 2], [-1, 2, -1]], dtype=np.float32) / 4.0
    srm_k2 = np.array([[0, -1, 0], [-1, 4, -1], [0, -1, 0]], dtype=np.float32) / 4.0
    res1 = np.asarray(cv2.filter2D(gray, cv2.CV_32F, srm_k1), dtype=np.float32)
    res2 = np.asarray(cv2.filter2D(gray, cv2.CV_32F, srm_k2), dtype=np.float32)
    srm_mean = float(np.mean(np.abs(res1)))
    srm_std = float(np.std(res1))
    srm_ratio = float(np.std(res2)) / (srm_std + 1e-4)

    nr = np.asarray(cv2.Laplacian(arr_orig[:, :, 0], cv2.CV_32F), dtype=np.float32).ravel()
    ng = np.asarray(cv2.Laplacian(arr_orig[:, :, 1], cv2.CV_32F), dtype=np.float32).ravel()
    nb = np.asarray(cv2.Laplacian(arr_orig[:, :, 2], cv2.CV_32F), dtype=np.float32).ravel()
    rg_corr = float(np.mean((nr - float(np.mean(nr))) * (ng - float(np.mean(ng)))) / (float(np.std(nr)) * float(np.std(ng)) + 1e-5))
    gb_corr = float(np.mean((ng - float(np.mean(ng))) * (nb - float(np.mean(nb)))) / (float(np.std(ng)) * float(np.std(nb)) + 1e-5))
    chroma_luma_ratio = (lap_cb + lap_cr) / (lap_y + 1.0)

    hsv = cv2.cvtColor(arr_u8, cv2.COLOR_RGB2HSV)
    hsv_sat = np.asarray(hsv[:, :, 1], dtype=np.float32)
    sat_mean = float(np.mean(hsv_sat)) / 255.0
    sat_std = float(np.std(hsv_sat)) / 255.0

    return np.asarray(
        [
            min(1.0, ela_mean / 15.0),
            min(1.0, ela_p99 / 60.0),
            min(1.0, ela_disp / 8.0),
            min(1.0, noise_disp / 12.0),
            min(1.0, math.log1p(lap_y) / 9.0),
            min(1.0, math.log1p(lap_cb) / 6.0),
            min(1.0, math.log1p(lap_cr) / 6.0),
            b0,
            b1,
            b2,
            b3,
            b4,
            hf_ratio,
            min(2.0, hf_edge),
            sat_mean,
            sat_std,
            min(2.0, srm_mean / 8.0),
            min(2.0, srm_std / 12.0),
            min(2.0, srm_ratio),
            max(-1.0, min(1.0, rg_corr)),
            max(-1.0, min(1.0, gb_corr)),
            max(-8.0, min(2.0, fft_slope)),
            min(2.0, chroma_luma_ratio),
            min(3.0, patch_std_iqr),
        ],
        dtype=np.float32,
    )
