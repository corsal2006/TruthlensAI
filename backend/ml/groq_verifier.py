"""
Groq Real-Time Fact-Check & Multilingual Whisper ASR Engine.
  1. `transcribe_audio_with_groq`: Whisper-large-v3-turbo Speech-to-Text for Hindi,
     Marathi, Hinglish, and English voice notes & video soundtracks.
  2. `verify_with_groq_and_live_news`: Fast retrieval-grounded reasoning:
     - Stage A: Extract clean current-events queries (`qwen/qwen3.8-27b` / fallback `openai/gpt-oss-20b`)
     - Stage B: Fetch live breaking news + body snippets via Google News + Bing News + IFCN/PIB RSS
     - Stage C: Grounded verification & structured XAI explanation via `openai/gpt-oss-120b`
       with instant failover to `qwen/qwen3.8-27b` and `openai/gpt-oss-20b` on 429/timeout.
"""

from __future__ import annotations

import json
import os
import re
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import httpx

from backend.ml.live_news import fetch_live_news_and_debunks

BACKEND_ENV_PATH = Path(__file__).resolve().parent.parent / ".env"
GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions"
GROQ_ASR_URL = "https://api.groq.com/openai/v1/audio/transcriptions"

_WHISPER_NOISE_TRANSCRIPTS = {
    "",
    "you",
    "thank you",
    "thank you.",
    "thanks for watching",
    "thanks for watching.",
    "bye.",
    "...",
}


def _get_groq_api_key() -> str | None:
    env_key = os.environ.get("GROQ_API_KEY", "").strip()
    if env_key:
        return env_key
    if BACKEND_ENV_PATH.exists():
        for line in BACKEND_ENV_PATH.read_text(encoding="utf-8", errors="ignore").splitlines():
            stripped = line.strip()
            if stripped.startswith("GROQ_API_KEY="):
                val = stripped.split("=", 1)[1].strip().strip('"').strip("'")
                if val:
                    return val
    return None


def _extract_fallback_queries(claim_text: str) -> list[str]:
    clean = re.sub(r"https?://\S+", " ", claim_text)
    words = re.findall(r"[\w\u0900-\u097F-]+", clean)
    q1 = " ".join(words[:10])
    entities = [w for w in words if len(w) >= 3 and (w[0].isupper() or bool(re.search(r"[\u0900-\u097F]", w)))]
    q2 = " ".join(entities[:6]) if len(entities) >= 2 else " ".join(words[:5])
    return [q for q in (q1, q2) if q]


def _extract_json_object(raw: str) -> dict[str, Any] | None:
    text = raw.strip()
    if not text:
        return None
    try:
        parsed = json.loads(text)
        return parsed if isinstance(parsed, dict) else None
    except Exception:
        pass
    start = text.find("{")
    end = text.rfind("}")
    if start != -1 and end > start:
        try:
            parsed = json.loads(text[start : end + 1])
            return parsed if isinstance(parsed, dict) else None
        except Exception:
            return None
    return None


def _call_groq_json(
    api_key: str,
    model: str,
    system_prompt: str,
    user_prompt: str,
    *,
    timeout: float = 12.0,
    max_tokens: int = 900,
    fail_fast_on_429: bool = True,
) -> tuple[dict[str, Any] | None, int]:
    payload: dict[str, Any] = {
        "model": model,
        "response_format": {"type": "json_object"},
        "temperature": 0.1,
        "max_tokens": max_tokens,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
    }
    if model.startswith("openai/gpt-oss"):
        payload["reasoning_effort"] = "low"

    last_status = 0
    attempts = 2 if fail_fast_on_429 else 3
    for attempt in range(attempts):
        try:
            with httpx.Client(timeout=timeout) as client:
                resp = client.post(
                    GROQ_CHAT_URL,
                    headers={"Authorization": f"Bearer {api_key}"},
                    json=payload,
                )
                last_status = resp.status_code
                if resp.status_code == 429 and fail_fast_on_429:
                    return None, 429
                if resp.status_code in (429, 503) and attempt < attempts - 1:
                    time.sleep(0.8 * (attempt + 1))
                    continue
                if resp.status_code != 200:
                    return None, resp.status_code
                msg = resp.json()["choices"][0]["message"]
                content = str(msg.get("content") or "")
                parsed = _extract_json_object(content)
                if parsed is not None:
                    return parsed, 200
                return None, 422
        except Exception:
            if attempt == 0:
                time.sleep(0.25)
                continue
            return None, last_status or 500
    return None, last_status


def transcribe_audio_with_groq(audio_bytes: bytes, filename: str = "voice.wav") -> dict[str, Any]:
    """Transcribe speech using Groq Whisper (`whisper-large-v3-turbo`)."""
    api_key = _get_groq_api_key()
    if not api_key or len(audio_bytes) < 512:
        return {"transcript": "", "language": None, "durationSec": None, "model": None}

    safe_name = Path(filename or "voice.wav").name
    if "." not in safe_name:
        safe_name = f"{safe_name}.wav"

    try:
        with httpx.Client(timeout=20.0) as client:
            resp = client.post(
                GROQ_ASR_URL,
                headers={"Authorization": f"Bearer {api_key}"},
                files={"file": (safe_name, audio_bytes, "application/octet-stream")},
                data={"model": "whisper-large-v3-turbo", "response_format": "verbose_json"},
            )
            if resp.status_code != 200:
                return {"transcript": "", "language": None, "durationSec": None, "model": None}
            data = resp.json()
            raw_text = str(data.get("text") or "").strip()
            segments = data.get("segments") or []
            avg_no_speech = (
                sum(float(s.get("no_speech_prob", 0.0)) for s in segments) / len(segments)
                if segments
                else 0.0
            )
            if raw_text.lower() in _WHISPER_NOISE_TRANSCRIPTS or avg_no_speech > 0.78:
                raw_text = ""

            raw_lang = str(data.get("language") or "").strip()
            lang_norm = raw_lang.title() if raw_lang else None
            dur = round(float(data.get("duration")), 2) if data.get("duration") is not None else None
            return {
                "transcript": raw_text[:2000],
                "language": lang_norm,
                "durationSec": dur,
                "model": "whisper-large-v3-turbo",
            }
    except Exception:
        return {"transcript": "", "language": None, "durationSec": None, "model": None}


def verify_with_groq_and_live_news(
    *,
    claim_text: str,
    modality: str,
    language: str,
    local_risk_score: int,
    forensics_context: str = "",
    ui_language: str = "en",
) -> dict[str, Any] | None:
    """
    Execute real-time current-events verification using live Google+Bing News & IFCN RSS
    and grounded Groq reasoning with fast automatic failover across live Groq models.
    """
    if os.environ.get("SATYACHECK_OFFLINE_EVAL") == "1":
        return None

    clean = claim_text.strip()
    if len(clean) < 12 or clean.startswith("[Visual analysis only") or clean.startswith("[Acoustic deepfake"):
        return None

    api_key = _get_groq_api_key()
    today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d (%a, %d %b %Y UTC)")

    # Stage A: Ultra-fast query formulation (Qwen 3.8 27B ~270ms, fallback GPT-OSS 20B)
    search_queries = _extract_fallback_queries(clean)
    is_factual_claim = True
    if api_key:
        q_sys = (
            f"Today is {today_str}. Extract two crisp web-news search queries from the text "
            "(translating Hindi/Marathi/Hinglish into accurate English keeping proper nouns & institutions like RBI/PIB/IMD):\n"
            "- `primaryQuery`: specific 4-7 word news search query capturing the core event/claim "
            "(preserve terms like 'PIB Fact Check' or 'RBI' if mentioned; NEVER invent words like 'login').\n"
            "- `entityQuery`: SHORT 2-4 word query naming ONLY the main person, city, organization, or policy "
            "(e.g. 'Mumbai Konkan rain IMD' or 'Meta outage Facebook' or 'RBI repo rate').\n"
            "- `isFactualClaim`: true ONLY if making a checkable public news, government, health, financial, or scam claim; "
            "false for casual chatter or song/story lines.\n"
            'Return JSON strictly: {"primaryQuery": string, "entityQuery": string, "isFactualClaim": boolean}.'
        )
        for q_model in ("qwen/qwen3.8-27b", "openai/gpt-oss-20b"):
            q_json, _ = _call_groq_json(
                api_key,
                q_model,
                q_sys,
                f"Text ({language}): {clean[:800]}",
                timeout=6.0,
                max_tokens=220,
            )
            if q_json:
                pq = str(q_json.get("primaryQuery") or "").strip()
                eq = str(q_json.get("entityQuery") or "").strip()
                if "isFactualClaim" in q_json:
                    is_factual_claim = bool(q_json.get("isFactualClaim"))
                extracted = [q for q in (pq, eq) if len(q) >= 3]
                if extracted:
                    search_queries = extracted
                break

    # Stage B: Live News & Fact-Check Retrieval (Google News + Bing News snippets + Marathi/Hindi feeds)
    native_q = clean if (language in ("Hindi", "Marathi") or re.search(r"[\u0900-\u097F]", clean)) else ""
    live_news = fetch_live_news_and_debunks(
        search_queries,
        language=language,
        max_items=8,
        native_query=native_q,
    )
    articles = live_news.get("articles", [])

    if not api_key:
        rec_map = {
            "hi": "स्थानीय ML संकेतों के साथ नीचे दिए गए ताज़ा समाचार स्रोतों की जाँच करें।",
            "mr": "स्थानिक ML संकेतांसोबत खाली दिलेले ताजे बातम्यांचे स्रोत तपासा.",
        }
        lbl_map = {
            "hi": "ताज़ा समाचार प्राप्त (LLM कुंजी अनुपलब्ध)",
            "mr": "ताज्या बातम्या उपलब्ध (LLM की अनुपलब्ध)",
        }
        rat_map = {
            "hi": f"'{live_news.get('queryUsed')}' के लिए {len(articles)} ताज़ा समाचार लेख प्राप्त हुए।",
            "mr": f"'{live_news.get('queryUsed')}' साठी {len(articles)} ताज्या बातम्या मिळाल्या.",
        }
        return {
            "verdictLabel": lbl_map.get(ui_language, "Live News Retrieved (LLM Key Unavailable)"),
            "aiRiskScore": None,
            "confidence": None,
            "claimExtracted": clean[:180],
            "rationale": rat_map.get(ui_language, f"Retrieved {len(articles)} live news articles for '{live_news.get('queryUsed')}'."),
            "evidencePoints": [],
            "citedArticles": articles[:4],
            "recommendedAction": rec_map.get(ui_language, "Review the live news sources below alongside the local ML risk signals."),
            "queryUsed": live_news.get("queryUsed", ""),
            "fetchedAt": live_news.get("fetchedAt"),
            "model": None,
        }

    lang_instruction = (
        "\n5. CRITICAL OUTPUT LANGUAGE: Write `verdictLabel`, `claimExtracted`, `rationale`, every `evidencePoints[].point`, and `recommendedAction` in natural, everyday Hindi (Devanagari script — हिंदी). Keep publisher/outlet names recognizable."
        if ui_language == "hi"
        else (
            "\n5. CRITICAL OUTPUT LANGUAGE: Write `verdictLabel`, `claimExtracted`, `rationale`, every `evidencePoints[].point`, and `recommendedAction` in natural, everyday Marathi (Devanagari script — मराठी). Keep publisher/outlet names recognizable."
            if ui_language == "mr"
            else ""
        )
    )

    # Compact prompt without 450-char Google wrapper URLs (saves ~1,000 TPM tokens per request)
    formatted_articles = "\n".join(
        f"[{idx}] ({'FACT-CHECKER' if a['isFactChecker'] else 'NEWS'}) {a['source']} | {a['publishedAt']} | {a['title']}"
        + (f" — {a['snippet'][:220]}" if a.get("snippet") else "")
        for idx, a in enumerate(articles)
    ) or "NO_LIVE_ARTICLES_RETURNED"

    system_prompt = (
        f"You are TruthLens AI's senior fact-checking and misinformation forensic verifier. Today's real-world date is {today_str}.\n"
        f"CRITICAL TEMPORAL ANCHOR: Your pretraining knowledge cutoff is older than {today_str}. ALL live news items dated 2025/2026 below are genuine real-time articles retrieved TODAY — NEVER call 2025/2026 dates 'future dates beyond knowledge cutoff'.\n"
        "You MUST be strictly factual, calibrated, and explainable for everyday users:\n"
        "1. Rely ONLY on the LIVE NEWS / FACT-CHECK ARTICLES below plus basic established science/logic (e.g. baking soda cannot cure cancer in 3 days; banks/RBI never ask for OTP via links).\n"
        "2. NEVER fabricate URLs, outlet names, or events absent from the retrieved items. Put matching integer indices ONLY inside `matchedArticleIndices` — NEVER write `(index 0)`, `Index 0`, or `[0]` inside prose. Name publishers & dates naturally (e.g., 'per Livemint on 14 Dec 2026').\n"
        "3. Start `rationale` with a crisp bottom-line reliability statement and calibrate `aiRiskScore` carefully:\n"
        "   - Corroborated real current events reported by reputable Indian/global media (`Verified / Corroborated`, aiRiskScore 4-25). If credible media confirm the core event/outage/policy without direct contradiction, treat as reliable even if some outlets omit one sub-detail.\n"
        "   - Official public-safety advisories, cyber-awareness warnings, or PIB Fact Check alerts warning users NOT to fall for a scam/link (`Verified / Official Safety Advisory`, aiRiskScore 6-22) — NEVER mark a legitimate safety warning risky just because it mentions scammers using OTP/KYC/free gifts.\n"
        "   - Benign everyday remark or routine weather/civic bulletin when IS_FACTUAL_CLAIM is false or harmless & LOCAL_RISK < 35 and media are authentic -> (`Verified / No Misinformation Cues`, aiRiskScore 8-22).\n"
        "   - Outdated/contradicted claims or political/financial rumors contradicted by today's retrieved facts (e.g. claiming an old interest rate is still unchanged after live 2026 articles show rate hikes, or claiming Rs 500 notes are banned / UPI capped when refuted) -> (`Likely False / Misleading`, aiRiskScore 76-96).\n"
        "   - Scams/phishing/miracle cures/urgency forwards (`Likely False / Misleading`, aiRiskScore 82-98).\n"
        "   - Unverified extraordinary breaking claims with zero reputable corroboration (`Unverified / Suspicious`, aiRiskScore 50-72).\n"
        "4. Notice `FORENSICS_CONTEXT` if supplied: synthetic voice/video/image detections reduce overall trustworthiness."
        + lang_instruction
        + "\nRespond strictly in valid JSON with exact keys:\n"
        '{"verdictLabel": string, "aiRiskScore": integer 0-100, "confidence": integer 50-99, '
        '"claimExtracted": string, "rationale": string (2-3 crisp user-friendly sentences naming publishers & dates cleanly), '
        '"evidencePoints": [{"point": string, "supports": "risk"|"credibility"|"context"}], '
        '"matchedArticleIndices": [integer], "recommendedAction": string}'
    )

    user_prompt = (
        f"MODALITY: {modality} | DETECTED LANGUAGE: {language} | IS_FACTUAL_CLAIM: {is_factual_claim} | LOCAL PYTORCH RISK SCORE: {local_risk_score}%\n"
        + (f"FORENSICS CONTEXT: {forensics_context}\n" if forensics_context else "")
        + f"SUBMITTED CLAIM / TRANSCRIPT:\n{clean[:1400]}\n\n"
        + f"LIVE RETRIEVED NEWS & FACT-CHECK ARTICLES (Query: '{live_news.get('queryUsed', '')}'):\n{formatted_articles}"
    )

    used_model = "openai/gpt-oss-120b"
    verdict_json: dict[str, Any] | None = None
    # Active verified Groq models with instant failover (no dead llama-3.3-70b-versatile, zero 429 retry stall)
    for candidate_model in ("openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b"):
        used_model = candidate_model
        verdict_json, _ = _call_groq_json(
            api_key,
            candidate_model,
            system_prompt,
            user_prompt,
            timeout=10.0,
            max_tokens=900,
            fail_fast_on_429=True,
        )
        if verdict_json is not None:
            break

    if verdict_json is None:
        is_hi = ui_language == "hi"
        is_mr = ui_language == "mr"
        high_risk = local_risk_score >= 70
        lbl = (
            ("संदिग्ध / भ्रामक" if is_hi else "संशयास्पद / दिशाभूल करणारे" if is_mr else "Likely False / Misleading")
            if high_risk
            else ("ताज़ा समाचार प्राप्त" if is_hi else "ताज्या बातम्या प्राप्त" if is_mr else "Live News Retrieved")
        )
        rat = (
            f"स्थानीय न्यूरल मॉडल ने {len(articles)} ताज़ा समाचारों के साथ जांच में जोखिम स्कोर {local_risk_score}% आंका।"
            if is_hi
            else (
                f"स्थानिक न्यूरल मॉडेलने {len(articles)} ताज्या बातम्यांसोबत तपासणीत जोखीम स्कोर {local_risk_score}% नोंदवला."
                if is_mr
                else f"Local neural + lexical engines scored {local_risk_score}% risk alongside {len(articles)} live RSS items for '{live_news.get('queryUsed')}'."
            )
        )
        return {
            "verdictLabel": lbl,
            "aiRiskScore": local_risk_score if high_risk else None,
            "confidence": 82 if high_risk else None,
            "claimExtracted": clean[:180],
            "rationale": rat,
            "evidencePoints": [],
            "citedArticles": articles[:4],
            "recommendedAction": (
                "विश्वास करने से पहले नीचे दिए गए सुरक्षा संकेतों और समाचार स्रोतों की जांच करें।"
                if is_hi
                else (
                    "विश्वास ठेवण्यापूर्वी खाली दिलेले सुरक्षा संकेत आणि बातम्यांचे स्रोत तपासा."
                    if is_mr
                    else "Inspect the security signals and retrieved news sources below before trusting this item."
                )
            ),
            "queryUsed": live_news.get("queryUsed", ""),
            "fetchedAt": live_news.get("fetchedAt"),
            "model": "live-rss-fallback",
        }

    cited_indices = verdict_json.get("matchedArticleIndices") or []
    cited_articles: list[dict[str, Any]] = []
    seen_u: set[str] = set()
    for raw_idx in cited_indices:
        try:
            idx = int(raw_idx)
        except (TypeError, ValueError):
            continue
        if 0 <= idx < len(articles):
            art = articles[idx]
            if art["url"] not in seen_u:
                seen_u.add(art["url"])
                cited_articles.append(art)

    for art in articles:
        if len(cited_articles) >= 4:
            break
        if art["url"] not in seen_u:
            seen_u.add(art["url"])
            cited_articles.append(art)

    raw_score = verdict_json.get("aiRiskScore", local_risk_score)
    ai_risk = max(3, min(98, round(float(raw_score)))) if isinstance(raw_score, (int, float)) else local_risk_score
    raw_conf = verdict_json.get("confidence", 85)
    conf = max(55, min(98, round(float(raw_conf)))) if isinstance(raw_conf, (int, float)) else 85

    ev_points: list[dict[str, str]] = []
    index_rx = re.compile(r"\s*\((?:indices?|idx|index)\s*[\d,\s–-]+\)|\s*\[(?:\d+(?:,\s*\d+)*)\]", re.I)

    def _polish_prose(raw_s: str) -> str:
        cleaned = index_rx.sub("", raw_s)
        return re.sub(r"\s{2,}", " ", cleaned).replace(" ,", ",").replace(" .", ".").strip()

    for item in (verdict_json.get("evidencePoints") or [])[:4]:
        if isinstance(item, dict) and item.get("point"):
            sup = str(item.get("supports") or "context")
            if sup not in ("risk", "credibility", "context"):
                sup = "context"
            ev_points.append({"point": _polish_prose(str(item["point"]))[:260], "supports": sup})

    return {
        "verdictLabel": str(verdict_json.get("verdictLabel") or "Evaluated"),
        "aiRiskScore": ai_risk,
        "confidence": conf,
        "claimExtracted": str(verdict_json.get("claimExtracted") or clean[:160]),
        "rationale": _polish_prose(str(verdict_json.get("rationale") or "")),
        "evidencePoints": ev_points,
        "citedArticles": cited_articles,
        "recommendedAction": str(verdict_json.get("recommendedAction") or "Verify against official primary portals before forwarding."),
        "queryUsed": live_news.get("queryUsed", ""),
        "fetchedAt": live_news.get("fetchedAt"),
        "model": used_model,
    }
