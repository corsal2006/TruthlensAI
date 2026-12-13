"""
Groq Real-Time Fact-Check & Multilingual Whisper ASR Engine.
  1. `transcribe_audio_with_groq`: Whisper-large-v3-turbo Speech-to-Text for Hindi,
     Marathi, Hinglish, and English voice notes & video soundtracks.
  2. `verify_with_groq_and_live_news`: Two-stage retrieval-grounded reasoning:
     - Stage A: Extract clean news & fact-check search queries (`openai/gpt-oss-20b` / fallback)
     - Stage B: Fetch live current-events articles via Google News + PIB/IFCN RSS (`live_news.py`)
     - Stage C: Grounded verification & structured XAI explanation via `openai/gpt-oss-120b`
       citing ONLY real retrieved article indices (never fabricating URLs).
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
    # Shorter entity-centric query (capitalized words / long terms)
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
    timeout: float = 16.0,
) -> dict[str, Any] | None:
    payload = {
        "model": model,
        "response_format": {"type": "json_object"},
        "temperature": 0.1,
        "max_tokens": 1800,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
    }
    for attempt in range(3):
        try:
            with httpx.Client(timeout=timeout) as client:
                resp = client.post(
                    GROQ_CHAT_URL,
                    headers={"Authorization": f"Bearer {api_key}"},
                    json=payload,
                )
                if resp.status_code in (429, 503) and attempt < 2:
                    time.sleep(1.2 * (attempt + 1))
                    continue
                if resp.status_code != 200:
                    return None
                msg = resp.json()["choices"][0]["message"]
                content = str(msg.get("content") or "")
                parsed = _extract_json_object(content)
                if parsed is not None:
                    return parsed
                return None
        except Exception:
            if attempt == 0:
                time.sleep(0.4)
                continue
            return None
    return None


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
    Execute real-time current-events verification using live Google News + IFCN RSS
    and grounded Groq reasoning (`openai/gpt-oss-120b` with fallback `qwen/qwen3.8-27b`).
    """
    if os.environ.get("SATYACHECK_OFFLINE_EVAL") == "1":
        return None

    clean = claim_text.strip()
    if len(clean) < 12 or clean.startswith("[Visual analysis only") or clean.startswith("[Acoustic deepfake"):
        return None

    api_key = _get_groq_api_key()
    today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d (%a, %d %b %Y UTC)")

    # Stage A: Fast query formulation for Google News + IFCN Fact-Check RSS
    search_queries = _extract_fallback_queries(clean)
    is_factual_claim = True
    if api_key:
        q_json = _call_groq_json(
            api_key,
            model="openai/gpt-oss-20b",
            system_prompt=(
                f"Today's date is {today_str}. Extract two web-news search queries from the text (translating Hindi/Marathi/Hinglish into clear English keeping proper nouns). If labeled 'On-screen news text' and 'Spoken audio' appear, focus queries on the primary public news headline/claim rather than incidental background remarks:\n"
                "- `primaryQuery`: specific 4-7 word query capturing the event/claim (NEVER invent words like 'login' unless literally in the text).\n"
                "- `entityQuery`: SHORT 2-4 word query naming ONLY the main person, city, ministry, or scheme (e.g. 'Delhi CM Rekha Gupta' or 'RBI 500 note') WITHOUT rumored outcome words like resigned/closed/banned, so current news about that entity is ALWAYS found.\n"
                "- `isFactualClaim`: true ONLY if the text makes a checkable public news, government, health, financial, or scam claim; false for casual conversational chatter, song/story lines, or general remarks.\n"
                'Return JSON strictly: {"primaryQuery": string, "entityQuery": string, "isFactualClaim": boolean}.'
            ),
            user_prompt=f"Text ({language}): {clean[:800]}",
            timeout=10.0,
        )
        if q_json:
            pq = str(q_json.get("primaryQuery") or "").strip()
            eq = str(q_json.get("entityQuery") or "").strip()
            if "isFactualClaim" in q_json:
                is_factual_claim = bool(q_json.get("isFactualClaim"))
            extracted = [q for q in (pq, eq) if len(q) >= 3]
            if extracted:
                search_queries = extracted

    # Stage B: Live News & Fact-Check Retrieval
    live_news = fetch_live_news_and_debunks(search_queries, language=language, max_items=8)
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
        # Even without Groq key, still return authentic retrieved live news articles cleanly!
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

    # Stage C: Grounded Verification via openai/gpt-oss-120b (fallback llama-3.3-70b-versatile, openai/gpt-oss-20b)
    formatted_articles = "\n".join(
        f"[{idx}] ({'FACT-CHECKER' if a['isFactChecker'] else 'NEWS'}) {a['source']} | {a['publishedAt']} | {a['title']}"
        + (f" — {a['snippet']}" if a.get("snippet") else "")
        + f" | {a['url']}"
        for idx, a in enumerate(articles)
    ) or "NO_LIVE_ARTICLES_RETURNED"

    system_prompt = (
        f"You are TruthLens AI's senior fact-checking and misinformation forensic verifier. Today is {today_str}.\n"
        "You MUST be strictly factual, calibrated, and explainable for everyday users:\n"
        "1. Rely ONLY on the LIVE NEWS / FACT-CHECK ARTICLES below plus basic established science/logic (e.g. baking soda does not cure cancer in 3 days; banks/RBI never ask for OTP via links).\n"
        "2. NEVER fabricate URLs, outlet names, or current events not present in the retrieved articles. Put matching integer indices ONLY inside `matchedArticleIndices` — NEVER write `(index 0)`, `Index 0`, or `[0]` inside `rationale` or `evidencePoints`. Cite actual publisher names and dates naturally in prose (e.g., 'per PIB Fact Check in May 2025' or 'The Hindu, Nov 2026').\n"
        "3. Start `rationale` with a crisp bottom-line reliability statement (e.g., 'Reliable — confirmed by...', 'Not reliable — contradicted by...', or 'Unverified — no reputable outlet reports...') and compare the submitted claim carefully against what the retrieved current-event articles actually say today:\n"
        "   - Corroborated real current events reported by reputable Indian/global media today (`Verified / Corroborated`, aiRiskScore 4-25). If major outlets confirm an ongoing official policy or event matching the headline (without contradicting dates), score 8-22.\n"
        "   - Official public-safety advisories, cyber-awareness warnings, or PIB Fact Check clarifications alerting users NOT to fall for a scam/link (`Verified / Official Safety Advisory`, aiRiskScore 6-22) — NEVER penalize a genuine warning merely because it mentions terms like 'OTP', 'KYC', or 'free laptop' while debunking them.\n"
        "   - Benign everyday/conversational remark, story quote, or ordinary commentary when IS_FACTUAL_CLAIM is false and LOCAL PYTORCH RISK SCORE < 35 and FORENSICS_CONTEXT shows authentic voice/media -> (`No Misinformation Cues Detected`, aiRiskScore 8-22)\n"
        "   - Contradicted political/civic rumors (e.g. if current articles show an official active/launching projects today and NONE report resignation/ban/closure, OR fact-checkers debunk it -> `Likely False / Misleading`, aiRiskScore 78-96, cite those articles to prove current status!)\n"
        "   - Scams/phishing/miracle cures/urgency forwards/suspicious non-.gov URLs (`Likely False / Misleading`, aiRiskScore 80-98)\n"
        "   - Unverified breaking news/health/financial claims with neither corroboration nor entity context (`Unverified / Suspicious`, aiRiskScore 50-72)\n"
        "4. Notice `forensics_context` if supplied (e.g. ViT deepfake face detection, AudioSpoofNet cloned voice probability, or phishing link indicators): synthetic media lowers trustworthiness even if text sounds real."
        + lang_instruction
        + "\nRespond strictly in valid JSON with exact keys:\n"
        '{"verdictLabel": string, "aiRiskScore": integer 0-100, "confidence": integer 50-99, '
        '"claimExtracted": string, "rationale": string (2-3 clear user-friendly sentences naming actual publishers/dates cleanly, zero raw index notation), '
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
    for candidate_model in ("openai/gpt-oss-120b", "llama-3.3-70b-versatile", "openai/gpt-oss-20b"):
        used_model = candidate_model
        verdict_json = _call_groq_json(api_key, candidate_model, system_prompt, user_prompt, timeout=18.0)
        if verdict_json is not None:
            break

    if verdict_json is None:
        return {
            "verdictLabel": (
                ("संदिग्ध / भ्रामक" if ui_language == "hi" else "संशयास्पद / दिशाभूल करणारे" if ui_language == "mr" else "Likely False / Misleading")
                if local_risk_score >= 70
                else ("ताज़ा समाचार प्राप्त" if ui_language == "hi" else "ताज्या बातम्या प्राप्त" if ui_language == "mr" else "Live News Retrieved")
            ),
            "aiRiskScore": local_risk_score if local_risk_score >= 70 else None,
            "confidence": 82 if local_risk_score >= 70 else None,
            "claimExtracted": clean[:180],
            "rationale": (
                f"स्थानीय न्यूरल व भाषाई मॉडल ने {len(articles)} ताज़ा समाचारों के साथ जांच में उच्च जोखिम ({local_risk_score}%) पाया।"
                if ui_language == "hi"
                else (
                    f"स्थानिक न्यूरल आणि भाषिक मॉडेलने {len(articles)} ताज्या बातम्यांसोबत तपासणीत उच्च जोखीम ({local_risk_score}%) आढळली."
                    if ui_language == "mr"
                    else f"Local neural + lexical engines flagged high risk ({local_risk_score}%) while cross-checking {len(articles)} live RSS items for '{live_news.get('queryUsed')}'."
                )
            ),
            "evidencePoints": [],
            "citedArticles": articles[:4],
            "recommendedAction": (
                "विश्वास करने से पहले नीचे दिए गए सुरक्षा संकेतों और समाचार स्रोतों की जांच करें।"
                if ui_language == "hi"
                else (
                    "विश्वास ठेवण्यापूर्वी खाली दिलेले सुरक्षा संकेत आणि बातम्यांचे स्रोत तपासा."
                    if ui_language == "mr"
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

    # Always attach up to 4 real articles if articles exist and LLM cited fewer than 2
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
