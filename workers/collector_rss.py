"""
RSS News Collector - fetches from multiple news RSS feeds.
Runs every 15-30 minutes via EventBridge.
Stores raw items into Supabase `items` table.
"""

import hashlib
import os
import sys
import logging
from datetime import datetime
from typing import List, Dict

import feedparser

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from shared.supabase_client import get_supabase

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("collector_rss")

RSS_FEEDS = [
    {"name": "News RSS - Traffic", "url": "https://example.com/rss/traffic", "type": "rss", "region": "central"},
    {"name": "News RSS - General", "url": "https://example.com/rss/general", "type": "rss", "region": "central"},
]


def compute_url_hash(url: str) -> str:
    return hashlib.sha256(url.encode("utf-8")).hexdigest()


def fetch_rss_feeds() -> List[Dict]:
    all_releases = []

    for feed_info in RSS_FEEDS:
        try:
            feed = feedparser.parse(feed_info["url"])
            for entry in feed.entries:
                title = entry.get("title", "")
                url = entry.get("link", "")
                excerpt = entry.get("summary", "")[:500] if entry.get("summary") else ""

                published_at = None
                if entry.get("published_parsed"):
                    published_at = datetime(*entry.published_parsed[:6]).isoformat()
                elif entry.get("updated_parsed"):
                    published_at = datetime(*entry.updated_parsed[:6]).isoformat()
                else:
                    published_at = datetime.utcnow().isoformat()

                all_releases.append({
                    "title": title,
                    "url": url,
                    "excerpt": excerpt,
                    "published_at": published_at,
                    "feed_name": feed_info["name"],
                    "feed_type": feed_info["type"],
                    "region": feed_info.get("region", "central"),
                })

        except Exception as e:
            logger.error(f"Failed to parse RSS feed {feed_info['url']}: {e}")
            continue

    logger.info(f"Fetched {len(all_releases)} items from RSS feeds")
    return all_releases


def ensure_source_exists(supabase, feed_info: Dict) -> str:
    result = supabase.table("sources").select("id").eq("name", feed_info["name"]).eq("type", feed_info["type"]).execute()
    if result.data:
        return result.data[0]["id"]

    result = supabase.table("sources").insert({
        "name": feed_info["name"],
        "url": feed_info["url"],
        "type": feed_info["type"],
    }).execute()
    return result.data[0]["id"]


def store_items(supabase, releases: List[Dict]):
    stored = 0
    skipped = 0

    # Group releases by feed
    feeds_map = {}
    for release in releases:
        key = release["feed_name"]
        if key not in feeds_map:
            feeds_map[key] = release

    for feed_name, release in feeds_map.items():
        feed_info = next((f for f in RSS_FEEDS if f["name"] == feed_name), None)
        if not feed_info:
            continue

        source_id = ensure_source_exists(supabase, feed_info)

    # Store each item
    for release in releases:
        url_hash = compute_url_hash(release["url"])

        existing = supabase.table("items").select("id").eq("url_hash", url_hash).execute()
        if existing.data:
            skipped += 1
            continue

        try:
            feed_info = next((f for f in RSS_FEEDS if f["name"] == release["feed_name"]), None)
            source_id = None
            if feed_info:
                src = supabase.table("sources").select("id").eq("name", feed_info["name"]).execute()
                if src.data:
                    source_id = src.data[0]["id"]

            supabase.table("items").insert({
                "source_id": source_id,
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


def main():
    supabase = get_supabase()
    releases = fetch_rss_feeds()
    store_items(supabase, releases)

    # Update last_ok_at for each RSS source
    for feed_info in RSS_FEEDS:
        supabase.table("sources").update({"last_ok_at": datetime.utcnow().isoformat()}).eq("name", feed_info["name"]).execute()


if __name__ == "__main__":
    main()
