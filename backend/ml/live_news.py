"""
Live Current-Events News & Indian Fact-Check Retriever (Google News + Bing News RSS).
Retrieves real-time breaking news and official debunks (PIB Fact Check, Alt News,
BOOM Live, Factly, Vishvas News, Reuters, The Hindu, Indian Express, PTI, Loksatta)
with direct publisher URL unwrapping, rich body snippets, and zero fabricated URLs.
"""

from __future__ import annotations

import html
import re
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from typing import Any
from urllib.parse import parse_qs, quote_plus, unquote, urlparse

import httpx

FACT_CHECK_HINTS = (
    "pib", "alt news", "altnews", "boom", "factly", "vishvas",
    "newschecker", "fact check", "fact-check", "afp fact", "reuters fact", "quint",
)

STOP_DEDUPE_WORDS = {
    "the", "a", "an", "in", "on", "at", "of", "for", "to", "from", "with",
    "and", "or", "is", "are", "was", "were", "by", "as", "amid", "after",
    "over", "live", "updates", "breaking", "news", "india", "today", "says",
}


def _clean_rss_query(text: str) -> str:
    no_urls = re.sub(r"https?://\S+", " ", text)
    cleaned = re.sub(r"[^\w\s\u0900-\u097F-]", " ", no_urls)
    words = [w for w in cleaned.split() if len(w) >= 2]
    return " ".join(words[:11]).strip()


def _parse_ts(pub_date: str) -> float:
    if not pub_date:
        return 0.0
    try:
        dt = parsedate_to_datetime(pub_date)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return float(dt.timestamp())
    except Exception:
        return 0.0


def _strip_html(raw: str, max_len: int = 320) -> str:
    txt = html.unescape(re.sub(r"<[^>]+>", " ", raw or ""))
    return re.sub(r"\s+", " ", txt).strip()[:max_len]


def _unwrap_publisher_url(raw_link: str) -> str:
    """Unwrap Bing News apiclick wrapper links directly to the real publisher article URL."""
    link = (raw_link or "").strip()
    if not link:
        return ""
    if "bing.com/news/apiclick" in link:
        try:
            qs = parse_qs(urlparse(link).query)
            target = qs.get("url", [""])[0]
            if target:
                decoded = unquote(target).strip()
                if decoded.startswith("http"):
                    return decoded
        except Exception:
            pass
    return link


def _extract_item_source(item: ET.Element, default_title: str) -> tuple[str, str]:
    title = default_title
    source = ""
    src_el = item.find("source")
    if src_el is not None and src_el.text:
        source = src_el.text.strip()
    if not source:
        for child in item:
            if child.tag.endswith("}Source") or child.tag.lower() == "news:source":
                if child.text and child.text.strip():
                    source = child.text.strip()
                    break
    if not source and " - " in title:
        title_part, src_part = title.rsplit(" - ", 1)
        title = title_part.strip()
        source = src_part.strip()
    return title, source


def _parse_rss_feed(url: str, max_per_feed: int = 7) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    try:
        with httpx.Client(timeout=5.5, follow_redirects=True) as client:
            resp = client.get(
                url,
                headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) TruthLensAI/2.1"},
            )
            if resp.status_code != 200 or not resp.text.strip():
                return items
            root = ET.fromstring(resp.text)
            for item in root.findall("./channel/item")[:max_per_feed]:
                raw_title = (item.findtext("title") or "").strip()
                link = _unwrap_publisher_url(item.findtext("link") or "")
                pub_date = (item.findtext("pubDate") or "").strip()
                desc = _strip_html(item.findtext("description") or "")
                if not raw_title or not link:
                    continue
                title, source = _extract_item_source(item, raw_title)

                # Google News RSS puts "<Title> <Source>" in <description>; suppress pure duplicates
                norm_title = re.sub(r"\W+", "", title.lower())
                norm_desc = re.sub(r"\W+", "", desc.lower())
                if norm_desc and norm_title and (norm_desc.startswith(norm_title[:40]) and len(norm_desc) <= len(norm_title) + len(re.sub(r"\W+", "", source.lower())) + 8):
                    desc = ""

                low_combo = f"{source} {title} {link}".lower()
                is_fc = any(hint in low_combo for hint in FACT_CHECK_HINTS)
                items.append(
                    {
                        "title": title[:220],
                        "source": source[:80] or "News Source",
                        "publishedAt": pub_date[:40],
                        "snippet": desc,
                        "url": link,
                        "isFactChecker": is_fc,
                        "_ts": _parse_ts(pub_date),
                    }
                )
    except Exception:
        return []
    return items


def _fetch_wikipedia_fallback(query_str: str) -> list[dict[str, Any]]:
    """Lightweight Wikipedia OpenSearch fallback for general knowledge / entity context when RSS is sparse."""
    if len(query_str) < 3:
        return []
    try:
        with httpx.Client(timeout=4.0, follow_redirects=True) as client:
            r = client.get(
                "https://en.wikipedia.org/w/api.php",
                params={
                    "action": "query",
                    "list": "search",
                    "srsearch": query_str,
                    "srlimit": 2,
                    "format": "json",
                },
                headers={"User-Agent": "TruthLensAI-LiveVerifier/2.1"},
            )
            if r.status_code != 200:
                return []
            hits = r.json().get("query", {}).get("search", []) or []
            out: list[dict[str, Any]] = []
            now_ts = datetime.now(timezone.utc).timestamp() - 86400 * 30
            for h in hits[:2]:
                title = str(h.get("title") or "").strip()
                snip = _strip_html(str(h.get("snippet") or ""), max_len=240)
                if title:
                    slug = quote_plus(title.replace(" ", "_"))
                    out.append(
                        {
                            "title": f"{title}: {snip[:140]}" if snip else title,
                            "source": "Wikipedia Reference",
                            "publishedAt": "Encyclopedic Reference",
                            "snippet": snip,
                            "url": f"https://en.wikipedia.org/wiki/{slug}",
                            "isFactChecker": False,
                            "_ts": now_ts,
                        }
                    )
            return out
    except Exception:
        return []


def _story_signature(title: str) -> str:
    tokens = [
        w for w in re.findall(r"[\w\u0900-\u097F]+", title.lower())
        if len(w) >= 3 and w not in STOP_DEDUPE_WORDS
    ]
    return " ".join(sorted(tokens[:5]))


def fetch_live_news_and_debunks(
    queries: list[str],
    language: str = "English",
    max_items: int = 8,
    native_query: str = "",
) -> dict[str, Any]:
    """Fetch live Google News + Bing News India/Global + IFCN/PIB RSS sorted by recency & snippet richness."""
    clean_queries = [_clean_rss_query(q) for q in queries if _clean_rss_query(q)]
    if not clean_queries:
        return {
            "queryUsed": "",
            "fetchedAt": datetime.now(timezone.utc).isoformat(),
            "articles": [],
            "factCheckHits": 0,
            "newsHits": 0,
            "error": "No searchable keywords extracted.",
        }

    primary_q = clean_queries[0]
    secondary_q = clean_queries[1] if len(clean_queries) > 1 else primary_q

    feed_urls = [
        # Bing News RSS provides rich real article body snippets + direct publisher links
        f"https://www.bing.com/news/search?q={quote_plus(primary_q)}&format=rss&mkt=en-IN",
        f"https://www.bing.com/news/search?q={quote_plus(secondary_q)}&format=rss&setlang=en",
        # Google News RSS captures breaking current-day Indian, global, and IFCN fact-check coverage
        f"https://news.google.com/rss/search?q={quote_plus(primary_q + ' when:7d')}&hl=en-IN&gl=IN&ceid=IN:en",
        f"https://news.google.com/rss/search?q={quote_plus(primary_q)}&hl=en-US&gl=US&ceid=US:en",
        f"https://news.google.com/rss/search?q={quote_plus(secondary_q + ' fact check OR PIB OR AltNews OR BOOM')}&hl=en-IN&gl=IN&ceid=IN:en",
    ]
    native_clean = _clean_rss_query(native_query)
    if language == "Marathi" or (native_clean and any(w in native_clean for w in ("आहे", "आहेत", "सांगितले", "मुंबई", "पुणे", "मराठी", "पाऊस", "शाळा", "बँक"))):
        q_mr = native_clean or primary_q
        feed_urls.append(f"https://news.google.com/rss/search?q={quote_plus(q_mr)}&hl=mr&gl=IN&ceid=IN:mr")
        feed_urls.append(f"https://www.bing.com/news/search?q={quote_plus(q_mr)}&format=rss")
    elif language == "Hindi" or re.search(r"[\u0900-\u097F]", primary_q) or native_clean:
        q_hi = native_clean or primary_q
        feed_urls.append(f"https://news.google.com/rss/search?q={quote_plus(q_hi)}&hl=hi&gl=IN&ceid=IN:hi")

    all_items: list[dict[str, Any]] = []
    with ThreadPoolExecutor(max_workers=len(feed_urls)) as pool:
        for batch in pool.map(_parse_rss_feed, feed_urls):
            all_items.extend(batch)

    if len(all_items) < 2:
        all_items.extend(_fetch_wikipedia_fallback(secondary_q))

    # Rank by recency AND rich body snippet availability (Bing snippets get tiny recency tiebreak bump)
    def _rank_key(art: dict[str, Any]) -> tuple[float, int]:
        ts = float(art.get("_ts", 0.0))
        has_snip = 1 if len(art.get("snippet") or "") >= 35 else 0
        return (-(ts + has_snip * 1800.0), -has_snip)

    newest_fc = sorted((a for a in all_items if a["isFactChecker"]), key=_rank_key)
    newest_news = sorted((a for a in all_items if not a["isFactChecker"]), key=_rank_key)

    fc_quota = min(3, max(1, max_items // 3))
    picked_fc = newest_fc[:fc_quota]
    picked_news = newest_news[: max_items + 4]
    blended = sorted(picked_news + picked_fc, key=_rank_key)

    deduped: list[dict[str, Any]] = []
    seen_titles: set[str] = set()
    seen_sigs: set[str] = set()

    # Pass 1: diversify distinct stories/outlets so wire syndicates do not hide other key reports
    for art in blended:
        tkey = re.sub(r"\W+", "", art["title"].lower())[:48]
        sig = _story_signature(art["title"])
        has_snip = len(art.get("snippet") or "") >= 35
        if not tkey or tkey in seen_titles:
            continue
        if sig and sig in seen_sigs and not has_snip:
            continue
        seen_titles.add(tkey)
        if sig:
            seen_sigs.add(sig)
        deduped.append({k: v for k, v in art.items() if k != "_ts"})
        if len(deduped) >= max_items:
            break

    # Pass 2: fill remaining slots if strict signature dedupe left room
    if len(deduped) < max_items:
        for art in blended:
            tkey = re.sub(r"\W+", "", art["title"].lower())[:48]
            if tkey and tkey not in seen_titles:
                seen_titles.add(tkey)
                deduped.append({k: v for k, v in art.items() if k != "_ts"})
            if len(deduped) >= max_items:
                break

    fc_hits = sum(1 for a in deduped if a["isFactChecker"])
    return {
        "queryUsed": primary_q,
        "fetchedAt": datetime.now(timezone.utc).isoformat(),
        "articles": deduped,
        "factCheckHits": fc_hits,
        "newsHits": len(deduped),
        "error": None if deduped else "No live matching news articles found for this query.",
    }
