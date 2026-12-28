"""
Karnataka Releases Collector - fetches press releases from Karnataka government.
Runs every 15-30 minutes via EventBridge.
Stores raw items into Supabase `items` table with region='karnataka'.
"""

import hashlib
import os
import sys
import logging
from datetime import datetime
from typing import List, Dict

import requests
from bs4 import BeautifulSoup

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from shared.supabase_client import get_supabase
from shared.models import RawItem

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("collector_karnataka")

KARNATAKA_URL = "https://www.karnataka.gov.in/"
SOURCE_NAME = "Karnataka Government Press Releases"
SOURCE_TYPE = "karnataka_release"


def compute_url_hash(url: str) -> str:
    return hashlib.sha256(url.encode("utf-8")).hexdigest()


def fetch_karnataka_releases() -> List[Dict]:
    try:
        resp = requests.get(KARNATAKA_URL, timeout=30, headers={"User-Agent": "NiyamBot/1.0"})
        resp.raise_for_status()
        soup = BeautifulSoup(resp.text, "html.parser")

        releases = []
        # Karnataka gov site structure - adjust selectors as needed
        release_blocks = soup.select(".press-release, .news-item, .release-item") or soup.find_all("div", class_="pressrelease")

        for block in release_blocks:
            link_tag = block.find("a", href=True)
            if not link_tag:
                continue

            title = link_tag.get_text(strip=True)
            url = link_tag["href"]
            if url.startswith("/"):
                url = "https://www.karnataka.gov.in" + url

            date_tag = block.find("span", class_="date") or block.find("time")
            published_at = None
            if date_tag:
                try:
                    published_at = datetime.fromisoformat(date_tag.get_text(strip=True))
                except ValueError:
                    published_at = None

            excerpt_tag = block.find("p")
            excerpt = excerpt_tag.get_text(strip=True)[:500] if excerpt_tag else ""

            releases.append({
                "title": title,
                "url": url,
                "excerpt": excerpt,
                "published_at": published_at.isoformat() if published_at else datetime.utcnow().isoformat(),
            })

        logger.info(f"Fetched {len(releases)} releases from Karnataka gov")
        return releases

    except Exception as e:
        logger.error(f"Karnataka collector failed: {e}")
        raise


def ensure_source_exists(supabase) -> str:
    result = supabase.table("sources").select("id").eq("name", SOURCE_NAME).eq("type", SOURCE_TYPE).execute()
    if result.data:
        return result.data[0]["id"]

    result = supabase.table("sources").insert({
        "name": SOURCE_NAME,
        "url": KARNATAKA_URL,
        "type": SOURCE_TYPE,
    }).execute()
    return result.data[0]["id"]


def store_items(supabase, releases: List[Dict], source_id: str):
    stored = 0
    skipped = 0

    for release in releases:
        url_hash = compute_url_hash(release["url"])

        existing = supabase.table("items").select("id").eq("url_hash", url_hash).execute()
        if existing.data:
            skipped += 1
            continue

        try:
            supabase.table("items").insert({
                "source_id": source_id,
                "url_hash": url_hash,
                "title": release["title"],
                "excerpt": release["excerpt"],
                "published_at": release["published_at"],
                "region": "karnataka",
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
    source_id = ensure_source_exists(supabase)
    releases = fetch_karnataka_releases()
    store_items(supabase, releases, source_id)

    supabase.table("sources").update({"last_ok_at": datetime.utcnow().isoformat()}).eq("id", source_id).execute()


if __name__ == "__main__":
    main()
