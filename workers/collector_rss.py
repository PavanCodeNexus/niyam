"""
RSS News Collector - fetches from multiple news RSS feeds.
Runs every 15-30 minutes via EventBridge.
Stores raw items into Supabase `items` table.

Feeds cover Karnataka and Central news; RSS sources are NOT official, so the
classifier only allows them to stay at stage "reported" (RULES.md rule 3).
"""

import hashlib
import os
import sys
import logging
from datetime import datetime, timezone
from typing import List, Dict

import feedparser
from bs4 import BeautifulSoup

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from shared.supabase_client import get_supabase_admin

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("collector_rss")

RSS_FEEDS = [
    {
        "name": "The Hindu - Karnataka",
        "url": "https://www.thehindu.com/news/national/karnataka/feeder/default.rss",
        "type": "rss",
        "region": "karnataka",
    },
    {
        "name": "Google News - Karnataka Government Rules",
        "url": (
            "https://news.google.com/rss/search?q=Karnataka+government+rules+OR+traffic+OR+notification"
            "+when:7d&hl=en-IN&gl=IN&ceid=IN:en"
        ),
        "type": "rss",
        "region": "karnataka",
    },
    {
        "name": "Google News - Bengaluru",
        "url": (
            "https://news.google.com/rss/search?q=Bengaluru+OR+Bangalore+government+OR+civic"
            "+when:7d&hl=en-IN&gl=IN&ceid=IN:en"
        ),
        "type": "rss",
        "region": "karnataka",
    },
    {
        "name": "NDTV - India News",
        "url": "https://feeds.feedburner.com/ndtvnews-india-news",
        "type": "rss",
        "region": "central",
    },
    {
        "name": "Google News - India Government Rules",
        "url": (
            "https://news.google.com/rss/search?q=India+government+new+rule+OR+notification+OR+law"
            "+when:7d&hl=en-IN&gl=IN&ceid=IN:en"
        ),
        "type": "rss",
        "region": "central",
    },
    {
        "name": "Google News - World",
        "url": (
            "https://news.google.com/rss/search?q=world+news+OR+international+relations+OR+foreign+affairs"
            "+when:7d&hl=en-IN&gl=IN&ceid=IN:en"
        ),
        "type": "rss",
        "region": "central",
    },
    {
        "name": "Google News - Artificial Intelligence",
        "url": (
            "https://news.google.com/rss/search?q=artificial+intelligence+OR+AI+policy+OR+generative+AI"
            "+when:7d&hl=en-IN&gl=IN&ceid=IN:en"
        ),
        "type": "rss",
        "region": "central",
    },
]

# Cap items per feed per run to keep LLM usage in check
MAX_ITEMS_PER_FEED = int(os.getenv("MAX_RSS_ITEMS_PER_FEED", "5"))


def compute_url_hash(url: str) -> str:
    """Compute SHA256 hash of URL for deduplication."""
    return hashlib.sha256(url.encode("utf-8")).hexdigest()


def clean_html(text: str) -> str:
    """Strip HTML tags from feed excerpts and truncate (never store full articles)."""
    if not text:
        return ""
    plain = BeautifulSoup(text, "html.parser").get_text(" ", strip=True)
    return plain[:500]


def fetch_rss_feeds() -> List[Dict]:
    """Fetch recent entries from all configured RSS feeds."""
    all_releases = []

    for feed_info in RSS_FEEDS:
        try:
            feed = feedparser.parse(feed_info["url"])
            count = 0
            for entry in feed.entries:
                if count >= MAX_ITEMS_PER_FEED:
                    break

                title = (entry.get("title") or "").strip()
                url = (entry.get("link") or "").strip()
                if not title or not url:
                    continue

                excerpt = clean_html(entry.get("summary", "") or entry.get("description", ""))

                published_at = None
                if entry.get("published_parsed"):
                    published_at = datetime(*entry.published_parsed[:6], tzinfo=timezone.utc).isoformat()
                elif entry.get("updated_parsed"):
                    published_at = datetime(*entry.updated_parsed[:6], tzinfo=timezone.utc).isoformat()
                else:
                    published_at = datetime.now(timezone.utc).isoformat()

                all_releases.append({
                    "title": title,
                    "url": url,
                    "excerpt": excerpt,
                    "published_at": published_at,
                    "feed_name": feed_info["name"],
                    "feed_type": feed_info["type"],
                    "region": feed_info.get("region", "central"),
                })
                count += 1

            logger.info(f"Fetched {count} items from {feed_info['name']}")

        except Exception as e:
            logger.error(f"Failed to parse RSS feed {feed_info['url']}: {e}")
            continue

    return all_releases


def ensure_source_exists(supabase, feed_info: Dict) -> str:
    """Ensure feed source exists in sources table, return source_id."""
    result = (
        supabase.table("sources").select("id")
        .eq("url", feed_info["url"]).limit(1).execute()
    )
    if result.data:
        return result.data[0]["id"]

    result = (
        supabase.table("sources").select("id")
        .eq("name", feed_info["name"]).eq("type", feed_info["type"]).limit(1).execute()
    )
    if result.data:
        return result.data[0]["id"]

    result = supabase.table("sources").insert({
        "name": feed_info["name"],
        "url": feed_info["url"],
        "type": feed_info["type"],
    }).execute()
    return result.data[0]["id"]


def store_items(supabase, releases: List[Dict]):
    """Store RSS entries into items table, skipping duplicates."""
    stored = 0
    skipped = 0

    # Ensure every feed has a source and remember its id
    source_ids = {}
    for feed_info in RSS_FEEDS:
        source_ids[feed_info["name"]] = ensure_source_exists(supabase, feed_info)

    for release in releases:
        url_hash = compute_url_hash(release["url"])

        existing = (
            supabase.table("items").select("id")
            .eq("url_hash", url_hash).limit(1).execute()
        )
        if existing.data:
            skipped += 1
            continue

        source_id = source_ids.get(release["feed_name"])
        if not source_id:
            continue

        try:
            supabase.table("items").insert({
                "source_id": source_id,
                "url": release["url"],
                "url_hash": url_hash,
                "title": release["title"],
                "excerpt": release["excerpt"],
                "published_at": release["published_at"],
                "region": release.get("region", "central"),
                "interest": None,
                "stage": None,
                "affected_profiles": None,
                "affects_you_reason": None,
            }).execute()
            stored += 1
        except Exception as e:
            logger.warning(f"Failed to insert item {release['title']}: {e}")
            continue

    logger.info(f"Stored {stored} new items, skipped {skipped} duplicates")
    return stored


def main(event=None, context=None):
    supabase = get_supabase_admin()
    releases = fetch_rss_feeds()
    store_items(supabase, releases)

    # Update last_ok_at for each RSS source that was reachable
    feed_names = {r["feed_name"] for r in releases}
    now = datetime.now(timezone.utc).isoformat()
    for feed_info in RSS_FEEDS:
        if feed_info["name"] in feed_names:
            supabase.table("sources").update({"last_ok_at": now}).eq(
                "url", feed_info["url"]
            ).execute()


if __name__ == "__main__":
    main()
