"""
Live Current-Events News & Indian Fact-Check Retriever (Google News RSS).
Retrieves real-time breaking news and official debunks (PIB Fact Check, Alt News,
BOOM Live, Factly, Vishvas News, Reuters, The Hindu, Indian Express, PTI) with
strict publisher/date preservation and zero fabricated URLs.
"""

from __future__ import annotations

import html
import re
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from typing import Any
from urllib.parse import quote_plus

import httpx

FACT_CHECK_HINTS = (
    "pib", "alt news", "altnews", "boom", "factly", "vishvas",
    "newschecker", "fact check", "fact-check", "afp fact", "reuters fact", "quint",
)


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


def _strip_html(raw: str) -> str:
    txt = html.unescape(re.sub(r"<[^>]+>", " ", raw or ""))
    return re.sub(r"\s+", " ", txt).strip()[:220]


def _parse_rss_feed(url: str, max_per_feed: int = 6) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    try:
        with httpx.Client(timeout=5.0, follow_redirects=True) as client:
            resp = client.get(
                url,
                headers={"User-Agent": "TruthLensAI-LiveVerifier/2.0 (+https://truthlens.ai)"},
            )
            if resp.status_code != 200 or not resp.text.strip():
                return items
            root = ET.fromstring(resp.text)
            for item in root.findall("./channel/item")[:max_per_feed]:
                title = (item.findtext("title") or "").strip()
                link = (item.findtext("link") or "").strip()
                pub_date = (item.findtext("pubDate") or "").strip()
                desc = _strip_html(item.findtext("description") or "")
                src_el = item.find("source")
                source = (src_el.text or "").strip() if src_el is not None and src_el.text else ""
                if not title or not link:
                    continue
                if not source and " - " in title:
                    title_part, src_part = title.rsplit(" - ", 1)
                    title = title_part.strip()
                    source = src_part.strip()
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
                headers={"User-Agent": "TruthLensAI-LiveVerifier/2.0"},
            )
            if r.status_code != 200:
                return []
            hits = r.json().get("query", {}).get("search", []) or []
            out: list[dict[str, Any]] = []
            now_ts = datetime.now(timezone.utc).timestamp() - 86400 * 30
            for h in hits[:2]:
                title = str(h.get("title") or "").strip()
                snip = _strip_html(str(h.get("snippet") or ""))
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


def fetch_live_news_and_debunks(
    queries: list[str],
    language: str = "English",
    max_items: int = 8,
) -> dict[str, Any]:
    """Fetch live Google News India + Global + IFCN/PIB fact-check RSS articles sorted by authority & recency."""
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
        f"https://news.google.com/rss/search?q={quote_plus(primary_q)}&hl=en-IN&gl=IN&ceid=IN:en",
        f"https://news.google.com/rss/search?q={quote_plus(primary_q + ' when:14d')}&hl=en-IN&gl=IN&ceid=IN:en",
        f"https://news.google.com/rss/search?q={quote_plus(secondary_q + ' fact check PIB AltNews BOOM')}&hl=en-IN&gl=IN&ceid=IN:en",
        f"https://news.google.com/rss/search?q={quote_plus(primary_q)}&hl=en-US&gl=US&ceid=US:en",
    ]
    if language in ("Hindi", "Marathi") or re.search(r"[\u0900-\u097F]", primary_q):
        feed_urls.append(
            f"https://news.google.com/rss/search?q={quote_plus(primary_q)}&hl=hi&gl=IN&ceid=IN:hi"
        )

    all_items: list[dict[str, Any]] = []
    with ThreadPoolExecutor(max_workers=len(feed_urls)) as pool:
        for batch in pool.map(_parse_rss_feed, feed_urls):
            all_items.extend(batch)

    if len(all_items) < 2:
        all_items.extend(_fetch_wikipedia_fallback(secondary_q))

    deduped: list[dict[str, Any]] = []
    seen_titles: set[str] = set()

    # Reserve slots for both newest general news (up-to-date current events) and newest fact-checks
    newest_fc = sorted((a for a in all_items if a["isFactChecker"]), key=lambda x: -float(x.get("_ts", 0.0)))
    newest_news = sorted((a for a in all_items if not a["isFactChecker"]), key=lambda x: -float(x.get("_ts", 0.0)))

    # Guarantee fresh breaking news isn't crowded out by old archival fact-check roundups
    fc_quota = min(3, max(1, max_items // 3))
    picked_fc = newest_fc[:fc_quota]
    picked_news = newest_news[: max_items - len(picked_fc)]
    blended = picked_news + picked_fc
    if len(blended) < max_items:
        used_ids = {id(x) for x in blended}
        rest = sorted((a for a in all_items if id(a) not in used_ids), key=lambda x: -float(x.get("_ts", 0.0)))
        blended.extend(rest[: max_items - len(blended)])

    # Sort final balanced feed newest-first by recency
    sorted_items = sorted(blended, key=lambda x: -float(x.get("_ts", 0.0)))
    for art in sorted_items:
        key = re.sub(r"\W+", "", art["title"].lower())[:48]
        if key and key not in seen_titles:
            seen_titles.add(key)
            clean_art = {k: v for k, v in art.items() if k != "_ts"}
            deduped.append(clean_art)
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
