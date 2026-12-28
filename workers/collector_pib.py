"""
PIB Collector - fetches press releases from Press Information Bureau India.
Runs every 15-30 minutes via EventBridge.
Stores raw items into Supabase `items` table with url_hash for deduplication.
"""

import hashlib
import os
import sys
import logging
from datetime import datetime
from typing import List, Dict, Optional

import requests
from bs4 import BeautifulSoup

# Add parent directory to path for shared modules
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from shared.supabase_client import get_supabase
from shared.models import RawItem

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("collector_pib")

PIB_URL = "https://pib.gov.in/PressReleasePage.aspx"
SOURCE_NAME = "Press Information Bureau (PIB)"
SOURCE_TYPE = "pib"


def compute_url_hash(url: str) -> str:
    """Compute SHA256 hash of URL for deduplication."""
    return hashlib.sha256(url.encode("utf-8")).hexdigest()


def fetch_pib_releases() -> List[Dict]:
    """Fetch press releases from PIB website."""
    try:
        resp = requests.get(PIB_URL, timeout=30, headers={"User-Agent": "NiyamBot/1.0"})
        resp.raise_for_status()
        soup = BeautifulSoup(resp.text, "html.parser")

        releases = []
        # PIB structure: press releases listed in specific elements
        # Adjust selectors based on actual PIB HTML structure
        release_blocks = soup.select(".press-release, .release-item, .news-item") or soup.find_all("div", class_="pressrelease")

        for block in release_blocks:
            link_tag = block.find("a", href=True)
            if not link_tag:
                continue

            title = link_tag.get_text(strip=True)
            url = link_tag["href"]
            if url.startswith("/"):
                url = "https://pib.gov.in" + url

            # Extract date if available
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

        logger.info(f"Fetched {len(releases)} releases from PIB")
        return releases

    except Exception as e:
        logger.error(f"PIB collector failed: {e}")
        # Per TRD.md: "A failing source must not stop the others"
        raise


def ensure_source_exists(supabase) -> str:
    """Ensure PIB source exists in sources table, return source_id."""
    result = supabase.table("sources").select("id").eq("name", SOURCE_NAME).eq("type", SOURCE_TYPE).execute()
    if result.data:
        return result.data[0]["id"]

    result = supabase.table("sources").insert({
        "name": SOURCE_NAME,
        "url": PIB_URL,
        "type": SOURCE_TYPE,
    }).execute()
    return result.data[0]["id"]


def store_items(supabase, releases: List[Dict], source_id: str):
    """Store releases into items table, skipping duplicates."""
    stored = 0
    skipped = 0

    for release in releases:
        url_hash = compute_url_hash(release["url"])

        # Check if already exists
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
                "region": None,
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
    """Entry point for PIB collector Lambda."""
    supabase = get_supabase()
    source_id = ensure_source_exists(supabase)
    releases = fetch_pib_releases()
    store_items(supabase, releases, source_id)

    # Update last_ok_at for source
    supabase.table("sources").update({"last_ok_at": datetime.utcnow().isoformat()}).eq("id", source_id).execute()


if __name__ == "__main__":
    main()
