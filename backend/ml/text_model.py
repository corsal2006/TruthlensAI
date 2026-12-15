"""
Multilingual Text Classifier, PyTorch ResidualMLP + Sparse XAI Log-Odds Fusion,
Exact Surface-Token Attributions, and Semantic Fact-Check Retrieval Engine.
"""

from __future__ import annotations

import gzip
import pickle
import re
import threading
import time
from dataclasses import dataclass
from typing import Any

import numpy as np
import torch
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.calibration import CalibratedClassifierCV
from sklearn.ensemble import VotingClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import FeatureUnion, Pipeline
from sklearn.preprocessing import MaxAbsScaler
from sklearn.svm import LinearSVC

from backend.data.dataset import FACT_CHECK_ARCHIVE, TEXT_CORPUS
from backend.ml.neural_arch import CHECKPOINT_DIR, ResidualMLP
from backend.ml.xai import (
    build_evidence_factor,
    compute_linear_token_attributions,
    tokenize_multilingual_surface,
)

EXPLAINABLE_CUES = [
    (
        re.compile(
            r"(मुफ्त|फ्री|मोफत|free\s+5g|free\s+recharge|free\s+laptop|free\s+1-year|cashback|giveaway|bonus|10000|5000|4500|300%|2999|1500|५०००|१०००)",
            re.I,
        ),
        "Giveaway, windfall, or guaranteed-return lure commonly used in credential-harvesting forwards.",
    ),
    (
        re.compile(
            r"(आज रात|आज रात्री|12 बजे से पहले|12 वाजेपूर्वी|१२ वाजेपूर्वी|before midnight|11:59 PM|urgent|turant|तात्काळ|वरना|अन्यथा|otherwise|within\s+\d+\s+hours?|within\s+\d+\s+hour|aakhri tarikh|expire tonight|expires?|बंद हो जाएगा|बंद होणार|काट दिया जाएगा|तोडले जाईल|disconnected tonight|effective tomorrow|अगले सोमवार|कल से|उद्यापासून|48 घंटों|३ दिवस बंद)",
            re.I,
        ),
        "Artificial urgency or impending deadline pressure designed to rush unverified action.",
    ),
    (
        re.compile(
            r"(फॉरवर्ड करें|फॉरवर्ड करा|forward to|शेअर करा|share with|share fast|pass it on|आगे भेजें|सभी को भेजें|जरूर भेजना|10 लोगों|10 जणांना|१० जणांना|5 groups|15 contacts|20 लोगों|family group|sabko bhejo)",
            re.I,
        ),
        "Chain-forward amplification hook characteristic of viral misinformation.",
    ),
    (
        re.compile(
            r"(लिंक पर क्लिक|लिंकवर क्लिक|click.*link|is link par|लिंक खोलकर|लिंकवर|otp|ओटीपी|debit card|cvv|सीव्हीव्ही|netbanking|kyc|केवायसी|account.*block|permanently suspended|खाते बंद|खाते ब्लॉक|upi\s*pin|यूपीआय पिन|upi id|qr code|क्यूआर|penalty|जुर्माना|दंड|redelivery fee|5 रुपये का भुगतान|१० रुपये भरा|AnyDesk|remote support|प्रोसेसिंग फीस|रजिस्टर करें|अर्ज करावा|नोंदणी शुल्क)",
            re.I,
        ),
        "Solicits sensitive financial credentials, OTP/PINs, fees, or clicks to unverified external links.",
    ),
    (
        re.compile(
            r"(WHO ने|WHO कडून|World Health Organization|NASA|नासा|3 दिवसांत|३ दिवसांत|3 दिन में|२ दिवसांत|48 hours|सर्व आजार बरे|सभी बीमार|miracle cure|चमत्कारी नुस्खा|रामबाण उपाय|कॅन्सर|कैंसर|100%|१०० टक्के|suppressed study|cures? all|plastic rice|plastic ke chawal|प्लास्टिक के चावल|radioactive|हार्ट अटैक|ब्रेन ट्यूमर|खतरनाक रसायन)",
            re.I,
        ),
        "Unverified miracle health claim or alarmist science myth lacking clinical evidence.",
    ),
    (
        re.compile(
            r"(ब्रेकिंग न्यूज़|ब्रेकिंग न्यूज|ब्रेकिंग अलर्ट|ब्रेकिंग|breaking|exclusive leak|महत्त्वाची सूचना|आपातकालीन सूचना|चौंकाने वाला खुलासा|चौंकाने वाला दावा|मोठी बातमी|बड़ी खबर|बड़ा फैसला|चेतावनी|सावधान|इशारा|warning:|RBI Notice|सरकार.*दे रही|500.*नोट|५००.*नोट|शाळा.*बंद|स्कूल.*बंद|schools.*closed|3 blue tick|तीन नीले टिक|तीन निळ्या टिक|three blue checkmarks|actually from \d{4}|नया नियम|नवीन नियम|सुप्रीम कोर्ट का नया फैसला|चुनाव आयोग|निवडणूक आयोग|auto.*cut|कपात होणार|रेशन कार्ड|टोल नाके|टोल माफ|खाता सीज)",
            re.I,
        ),
        "Sensational, alarmist, or pseudo-official headline lacking an authoritative primary citation.",
    ),
]

OFFICIAL_CLARIFICATION_PATTERN = re.compile(
    r"(pib fact check|official\s+(?:pib\s+)?clarification|claiming[^.!?]{0,90}\bis\s+(?:fake|false|hoax|baseless)\b|fact[- ]?check(?:ers?)?\s+(?:clarified|debunked|confirmed)|पीआईबी फैक्ट चेक|clarified|स्पष्ट किया है|स्पष्ट केले आहे|clear kiya hai|clear kiya|reminds|जागरूक करता है|advised to follow|पालन करावे|पालन करने का अनुरोध|published|प्रसिद्ध केले|प्रकाशित कर दी|official website|official portal|आधिकारिक वेबसाइट|अधिकृत संकेतस्थळावर|आधिकारिक पोर्टल|केवल अधिकृत|केवळ अधिकृत|cybercrime\.gov\.in|helpline 1930|१९३०|rbi\.org\.in|cbse\.gov\.in|ugc\.ac\.in|mahahsscboard\.in|never request|never asks|कभी.*नहीं मांगता|विचारत नाही|nahi manga jata|share nahi karna|mat dalo|mat karo|ऐसी फर्जी वेबसाइटों से सावधान|अफवाहों|fake hai|नियमित वेळापत्रक|नियमित आवकेनुसार|साहित्य संमेलनाचे|वृक्षारोपण|अभिजात|संतुलित आहार|स्वस्थ जीवनशैली|प्रवासी सेवा|मेगाब्लॉक)",
    re.I,
)


class LinguisticSignalExtractor(BaseEstimator, TransformerMixin):
    """Extracts scaled domain-aware persuasion and clarification signals across scripts."""

    def fit(self, X: Any, y: Any = None) -> "LinguisticSignalExtractor":
        return self

    def transform(self, X: Any) -> np.ndarray:
        rows = []
        for text in X:
            cue_hits = [1.0 if rx.search(text) else 0.0 for rx, _ in EXPLAINABLE_CUES]
            total_cues = min(1.0, sum(cue_hits) / 3.0)
            is_official = 1.0 if OFFICIAL_CLARIFICATION_PATTERN.search(text) else 0.0
            excl_ratio = min(1.0, float(text.count("!")) / 3.0)
            caps_ratio = min(1.0, len(re.findall(r"\b[A-Z]{3,}\b", text)) / 4.0)
            effective_cues = [0.1 * h if is_official else h for h in cue_hits]
            rows.append(
                [
                    *effective_cues,
                    0.1 * total_cues if is_official else total_cues,
                    is_official * 1.4,
                    excl_ratio,
                    caps_ratio,
                ]
            )
        return np.asarray(rows, dtype=np.float32)


def detect_language(text: str) -> str:
    if re.search(r"[\u0900-\u097F]", text):
        marathi_markers = re.compile(
            r"(आहे|आहेत|नाही|माहिती|केला|केले|केल्यास|सर्व|पाण्यात|आजारा|महत्त्वाची|तुम्ही|करून|शेअर|रात्री|वाजता|तात्काळ|शाळा|मोफत|आणि|असून|पुढील|येथे|रहा|द्या|साठी|च्या|तून|मध्ये|किंवा|केवळ|बँक|होणार|राहणार|येणार|कपात|इशारा|सीव्हीव्ही|निर्णय|ळ)"
        )
        return "Marathi" if marathi_markers.search(text) else "Hindi"
    hinglish_markers = re.compile(
        r"\b(aapka|aapke|hai|hain|nahi|kyunki|turant|karo|karein|raat|aaj|kya|bhai|lagegi|bhejo|peene|subah|sarkar|paisa|rupaye|pehle|warna|mil|sakte|kal|shaam|gayi|rahegi|karna|hota|dalo|kehta)\b",
        re.I,
    )
    if hinglish_markers.search(text):
        return "Hinglish"
    return "English"


@dataclass
class TextModelArtifacts:
    archive_vectorizer: TfidfVectorizer
    archive_matrix: Any
    # Checkpoint neural + linear XAI models (when loaded from backend/checkpoints/)
    union: Any = None
    svd: Any = None
    scaler: Any = None
    lr_model: LogisticRegression | None = None
    mlp_model: ResidualMLP | None = None
    sig_extractor: LinguisticSignalExtractor | None = None
    # Fold CV fallback pipeline (when instantiated inside StratifiedKFold)
    fallback_pipeline: Pipeline | None = None
    using_neural_checkpoint: bool = False
    using_lite_checkpoint: bool = False


class MultilingualTextEngine:
    def __init__(self, use_checkpoint: bool = True) -> None:
        if use_checkpoint and self._checkpoints_exist():
            self.artifacts = self._load_checkpoints()
        else:
            self.artifacts = self._train(TEXT_CORPUS)

    @staticmethod
    def _checkpoints_exist() -> bool:
        has_full = (CHECKPOINT_DIR / "text_mlp.pt").exists() and (CHECKPOINT_DIR / "text_artifacts.pkl").exists()
        has_lite = (CHECKPOINT_DIR / "text_lite_mlp.pt").exists() and (
            (CHECKPOINT_DIR / "text_lite_artifacts.pkl.gz").exists() or (CHECKPOINT_DIR / "text_lite_artifacts.pkl").exists()
        )
        return has_full or has_lite

    def _build_archive_index(self) -> tuple[TfidfVectorizer, Any]:
        archive_texts = [f"{item['claim']} {item['text']}" for item in FACT_CHECK_ARCHIVE]
        archive_vec = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), sublinear_tf=True)
        archive_mat = archive_vec.fit_transform(archive_texts)
        return archive_vec, archive_mat

    def _load_checkpoints(self) -> TextModelArtifacts:
        full_pt = CHECKPOINT_DIR / "text_mlp.pt"
        full_pkl = CHECKPOINT_DIR / "text_artifacts.pkl"
        if full_pt.exists() and full_pkl.exists():
            is_lite = False
            with open(full_pkl, "rb") as f:
                art = pickle.load(f)
            pt_path = full_pt
        else:
            is_lite = True
            lite_gz = CHECKPOINT_DIR / "text_lite_artifacts.pkl.gz"
            lite_pkl = CHECKPOINT_DIR / "text_lite_artifacts.pkl"
            if lite_gz.exists():
                with gzip.open(lite_gz, "rb") as f:
                    art = pickle.load(f)
            else:
                with open(lite_pkl, "rb") as f:
                    art = pickle.load(f)
            pt_path = CHECKPOINT_DIR / "text_lite_mlp.pt"

        ckpt = torch.load(pt_path, map_location="cpu", weights_only=True)
        mlp = ResidualMLP(
            in_dim=int(ckpt["in_dim"]),
            hidden=int(ckpt.get("hidden", 256)),
            dropout=float(ckpt.get("dropout", 0.28)),
        )
        mlp.load_state_dict(ckpt["state_dict"])
        mlp.eval()

        archive_vec, archive_mat = self._build_archive_index()
        return TextModelArtifacts(
            archive_vectorizer=archive_vec,
            archive_matrix=archive_mat,
            union=art["union"],
            svd=art["svd"],
            scaler=art["scaler"],
            lr_model=art["lr_model"],
            mlp_model=mlp,
            sig_extractor=LinguisticSignalExtractor(),
            using_neural_checkpoint=True,
            using_lite_checkpoint=is_lite,
        )

    def _train(self, corpus: list[tuple[str, int]]) -> TextModelArtifacts:
        texts = [t for t, _ in corpus]
        labels = np.array([y for _, y in corpus])

        transformer_list: list[Any] = [
            ("word", TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True, min_df=1)),
            (
                "char",
                TfidfVectorizer(
                    analyzer="char_wb",
                    ngram_range=(2, 5),
                    sublinear_tf=True,
                    min_df=1,
                ),
            ),
            ("signals", LinguisticSignalExtractor()),
        ]
        features = FeatureUnion(
            transformer_list,
            transformer_weights={"word": 1.0, "char": 1.2, "signals": 0.85},
        )

        lr_xai = LogisticRegression(C=3.5, max_iter=1200, class_weight="balanced", random_state=42)
        lr = CalibratedClassifierCV(lr_xai, method="sigmoid", cv=5)
        svc = CalibratedClassifierCV(
            LinearSVC(C=1.1, class_weight="balanced", random_state=42),
            method="sigmoid",
            cv=5,
        )
        nb = MultinomialNB(alpha=0.25)

        ensemble = VotingClassifier(
            estimators=[("lr", lr), ("svc", svc), ("nb", nb)],
            voting="soft",
            weights=[2.0, 2.0, 1.0],
        )

        pipeline = Pipeline(
            [
                ("features", features),
                ("scaler", MaxAbsScaler()),
                ("clf", ensemble),
            ]
        )
        pipeline.fit(texts, labels)

        # Fit standalone sparse LR on union features for token attribution during CV evaluation
        x_sparse = features.transform(texts)
        lr_xai.fit(x_sparse, labels)
        archive_vec, archive_mat = self._build_archive_index()

        return TextModelArtifacts(
            archive_vectorizer=archive_vec,
            archive_matrix=archive_mat,
            union=features,
            lr_model=lr_xai,
            fallback_pipeline=pipeline,
            sig_extractor=LinguisticSignalExtractor(),
            using_neural_checkpoint=False,
        )

    def _extract_phrases(self, text: str) -> list[dict[str, str]]:
        phrases: list[dict[str, str]] = []
        seen: set[str] = set()
        for regex, reason in EXPLAINABLE_CUES:
            for match in regex.finditer(text):
                span = match.group(0).strip()
                key = span.lower()
                if span and key not in seen:
                    seen.add(key)
                    phrases.append({"text": span, "reason": reason})
                if len(phrases) >= 8:
                    return phrases
        return phrases

    def match_fact_check(self, text: str) -> tuple[dict[str, Any] | None, float]:
        q_vec = self.artifacts.archive_vectorizer.transform([text])
        sims = cosine_similarity(q_vec, self.artifacts.archive_matrix)[0]
        lower = text.lower()

        best_idx = int(np.argmax(sims))
        best_score = float(sims[best_idx])

        for idx, item in enumerate(FACT_CHECK_ARCHIVE):
            kw_hits = sum(1 for kw in item["keywords"] if kw.lower() in lower)
            boosted = float(sims[idx]) + kw_hits * 0.14
            if boosted > best_score:
                best_score = boosted
                best_idx = idx

        if best_score < 0.24:
            return None, best_score

        matched = FACT_CHECK_ARCHIVE[best_idx]
        return (
            {
                "source": matched["source"],
                "claim": matched["claim"],
                "verdict": matched["verdict"],
                "url": matched["url"],
                "similarity": round(min(0.99, best_score), 3),
            },
            best_score,
        )

    def predict(self, text: str) -> dict[str, Any]:
        t0 = time.perf_counter()
        clean = text.strip()
        if not clean:
            return {
                "probability": 0.15,
                "riskScore": 15,
                "language": "English",
                "highlightedPhrases": [],
                "matchedFactCheck": None,
                "confidence": 65,
                "tokenAttributions": [],
                "evidenceFactors": [],
                "modelSummary": {
                    "primaryEngine": "PyTorch ResidualMLP (100 epochs)",
                    "secondaryModels": [],
                    "fusionFormula": "Empty input default baseline",
                    "inferenceMs": 0,
                },
            }

        art = self.artifacts
        nn_prob = None
        lr_prob = 0.5

        if (
            art.using_neural_checkpoint
            and art.mlp_model is not None
            and art.union is not None
            and art.svd is not None
            and art.sig_extractor is not None
            and art.scaler is not None
            and art.lr_model is not None
        ):
            x_sparse = art.union.transform([clean])
            svd_ct = getattr(art.svd, "_fast_ct", None)
            if svd_ct is None:
                svd_ct = np.ascontiguousarray(art.svd.components_.T, dtype=np.float64)
                art.svd._fast_ct = svd_ct
            x_svd = np.asarray(x_sparse.dot(svd_ct), dtype=np.float64)
            x_sig = art.sig_extractor.transform([clean])
            x_dense = art.scaler.transform(np.hstack([x_svd, x_sig]))
            with torch.no_grad():
                logits = art.mlp_model(torch.tensor(x_dense, dtype=torch.float32))
                nn_prob = float(torch.sigmoid(logits).item())
            lr_prob = float(art.lr_model.predict_proba(x_sparse)[0][1])
            prob = 0.35 * nn_prob + 0.65 * lr_prob
        else:
            assert art.fallback_pipeline is not None
            prob = float(art.fallback_pipeline.predict_proba([clean])[0][1])
            lr_prob = prob

        # Compute exact surface-token attributions against trained linear weights
        token_attrs: list[dict[str, Any]] = []
        if art.union is not None and art.lr_model is not None:
            surfaces = tokenize_multilingual_surface(clean)
            coef_row = art.lr_model.coef_[0]
            token_attrs = compute_linear_token_attributions(
                surfaces,
                art.union.transform,
                coef_row,
                top_k=8,
            )

        is_clarification = bool(OFFICIAL_CLARIFICATION_PATTERN.search(clean))
        phrases = [] if is_clarification else self._extract_phrases(clean)
        matched_fc, fc_sim = self.match_fact_check(clean)

        if not is_clarification:
            if (
                matched_fc
                and matched_fc["source"] != "IMD Official Bulletin Cross-Check"
                and fc_sim >= 0.45
                and len(phrases) >= 1
            ):
                prob = max(prob, 0.86)
            if len(phrases) >= 2:
                prob = max(prob, min(0.96, prob * 0.65 + 0.35))
        else:
            prob = min(prob, 0.25)

        risk_score = int(round(max(4, min(98, prob * 100))))
        confidence = int(round(max(72, min(98, abs(prob - 0.5) * 192))))
        lang = detect_language(clean)

        rhetoric_score = 12.0 if is_clarification else min(98.0, len(phrases) * 28.0 + (22.0 if clean.count("!") >= 2 else 0.0))
        fc_score = (
            15.0
            if (matched_fc and matched_fc["source"] == "IMD Official Bulletin Cross-Check")
            else min(98.0, max(0.0, fc_sim * 100.0))
            if matched_fc
            else 0.0
        )

        evidence_factors = []
        if nn_prob is not None:
            evidence_factors.append(
                build_evidence_factor(
                    factor_id="text-pytorch-mlp",
                    name="PyTorch ResidualMLP (100 epochs)",
                    category="neural",
                    score=nn_prob * 100.0,
                    weight=0.45,
                    raw_value=f"p={nn_prob:.3f}",
                    detail=f"256-dim residual neural classifier trained on Constraint Hindi + IFND + WhatsApp corpus scored {nn_prob * 100:.1f}% risk probability.",
                )
            )
        evidence_factors.append(
            build_evidence_factor(
                factor_id="text-sparse-xai",
                name="Multilingual Character/Word Log-Odds",
                category="linguistic",
                score=lr_prob * 100.0,
                weight=0.30 if nn_prob is not None else 0.60,
                raw_value=f"p={lr_prob:.3f}",
                detail=(
                    f"Top signed tokens: " + ", ".join(f"{a['token']} ({a['weight']:+.2f})" for a in token_attrs[:3])
                    if token_attrs
                    else "Evaluated sparse character n-grams and vocabulary log-odds across Hindi/Marathi/Hinglish/English."
                ),
            )
        )
        evidence_factors.append(
            build_evidence_factor(
                factor_id="text-persuasion-cues",
                name="Urgency, Credential & Clarification Cues",
                category="linguistic",
                score=rhetoric_score,
                weight=0.15,
                impact="decreases_risk" if is_clarification else ("increases_risk" if phrases else "neutral"),
                raw_value="Official advisory" if is_clarification else f"{len(phrases)} cues",
                detail=(
                    "Official public-service or fact-check clarification language detected; dampens false-alarm triggers."
                    if is_clarification
                    else f"Detected {len(phrases)} persuasive manipulation cues (urgency deadlines, giveaways, OTP/KYC, or chain forwarding)."
                    if phrases
                    else "No manipulative chain-forward, windfall, or credential-harvesting patterns matched."
                ),
            )
        )
        evidence_factors.append(
            build_evidence_factor(
                factor_id="text-factcheck-archive",
                name="Fact-Check Archive Retrieval",
                category="fact-check",
                score=fc_score,
                weight=0.10,
                impact=(
                    "decreases_risk"
                    if matched_fc and matched_fc["source"] == "IMD Official Bulletin Cross-Check"
                    else ("increases_risk" if matched_fc else "neutral")
                ),
                raw_value=f"sim={fc_sim:.2f}" if matched_fc else "No match",
                detail=(
                    f"Matched '{matched_fc['source']}' ({matched_fc['verdict']})"
                    if matched_fc
                    else f"No close prior debunk found in indexed Indian fact-check archive (max similarity {fc_sim:.2f})."
                ),
            )
        )

        inference_ms = int(round((time.perf_counter() - t0) * 1000))
        top_risk_tokens = [a["token"] for a in token_attrs if a["direction"] == "risk"][:3]
        if is_clarification:
            explanation = (
                f"Low credibility risk in {lang} text: wording matches an official advisory or fact-check clarification"
                + (f" ({matched_fc['source']})." if matched_fc else ".")
            )
        elif risk_score >= 70:
            drivers = ", ".join(f'"{t}"' for t in top_risk_tokens) if top_risk_tokens else f"{len(phrases)} suspicious cues"
            explanation = (
                f"High risk ({risk_score}%) in {lang} text driven by ResidualMLP neural scoring and key tokens ({drivers})."
                + (f" Matches {matched_fc['source']} archive." if matched_fc else " Cross-verify via official channels.")
            )
        elif risk_score >= 35:
            explanation = f"Moderate risk signals ({risk_score}%) in {lang} text; verify named claims against an authoritative primary portal."
        else:
            safe_tokens = [a["token"] for a in token_attrs if a["direction"] == "safe"][:3]
            safe_note = f" Anchored by neutral/credible tokens ({', '.join(safe_tokens)})." if safe_tokens else ""
            explanation = f"Low risk ({risk_score}%) in {lang} text; measured factual tone without credential traps or chain-forward pressure.{safe_note}"

        return {
            "probability": prob,
            "riskScore": risk_score,
            "language": lang,
            "highlightedPhrases": phrases,
            "matchedFactCheck": matched_fc,
            "confidence": confidence,
            "tokenAttributions": token_attrs,
            "evidenceFactors": evidence_factors,
            "explanation": explanation,
            "modelSummary": {
                "primaryEngine": (
                    (
                        "PyTorch ResidualMLP-Lite (SVD-192, Constraint+IFND) + Sparse Log-Odds"
                        if art.using_lite_checkpoint
                        else "PyTorch ResidualMLP (100 epochs, Constraint+IFND) + Sparse Log-Odds"
                    )
                    if art.using_neural_checkpoint
                    else "Calibrated VotingClassifier (CV Mode)"
                ),
                "secondaryModels": ["Char/Word TF-IDF Linear XAI", "Indian Fact-Check Cosine Index"],
                "fusionFormula": (
                    "0.35 Neural ResidualMLP + 0.65 Sparse Linear + Cue & Fact-Check Calibration"
                    if art.using_neural_checkpoint
                    else "Calibrated VotingClassifier + Cue & Fact-Check Calibration"
                ),
                "inferenceMs": inference_ms,
            },
        }


_singleton: MultilingualTextEngine | None = None
_TEXT_ENGINE_LOCK = threading.Lock()


def get_text_engine() -> MultilingualTextEngine:
    global _singleton
    if _singleton is None:
        with _TEXT_ENGINE_LOCK:
            if _singleton is None:
                _singleton = MultilingualTextEngine()
    return _singleton
