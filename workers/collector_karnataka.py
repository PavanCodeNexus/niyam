"""
Karnataka Releases Collector - fetches official releases relevant to Karnataka.

karnataka.gov.in and dipr.karnataka.gov.in do not expose a current, machine-readable
press release feed (DIPR only publishes stale PDF documents). PIB's Bengaluru regional
office does publish a live English listing, so we use that as the Karnataka official
stream: https://www.pib.gov.in/allRel.aspx?Lang=1&reg=20

Runs every 15-30 minutes via EventBridge.
Stores raw items into Supabase `items` table with region='karnataka'.
"""

import hashlib
import os
import sys
import logging
from datetime import datetime, timezone
from typing import List, Dict

import requests
from bs4 import BeautifulSoup

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from shared.supabase_client import get_supabase_admin

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("collector_karnataka")

KARNATAKA_URL = "https://www.pib.gov.in/allRel.aspx?Lang=1&reg=20"
SOURCE_NAME = "PIB Bengaluru (Karnataka)"
SOURCE_TYPE = "pib"

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/120.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
}

MAX_ITEMS_PER_RUN = int(os.getenv("MAX_KARNATAKA_ITEMS", "10"))


def compute_url_hash(url: str) -> str:
    """Compute SHA256 hash of URL for deduplication."""
    return hashlib.sha256(url.encode("utf-8")).hexdigest()


def fetch_karnataka_releases() -> List[Dict]:
    """Fetch English releases from PIB Bengaluru regional listing."""
    try:
        resp = requests.get(KARNATAKA_URL, timeout=30, headers=HEADERS)
        resp.raise_for_status()
        soup = BeautifulSoup(resp.text, "html.parser")

        releases = []
        seen = set()

        for a in soup.find_all("a", href=True):
            href = a.get("href", "")
            if "PressReleaseDetail" not in href:
                continue

            title = (a.get("title") or a.get_text(" ", strip=True)).strip()
            if not title or len(title) < 10:
                continue

            url = href
            if url.startswith("/"):
                url = "https://www.pib.gov.in" + url
            if url in seen:
                continue
            seen.add(url)

            releases.append({
                "title": title,
                "url": url,
                "excerpt": "",
                "published_at": datetime.now(timezone.utc).isoformat(),
            })

            if len(releases) >= MAX_ITEMS_PER_RUN:
                break

        logger.info(f"Fetched {len(releases)} releases from PIB Bengaluru (Karnataka)")
        return releases

    except Exception as e:
        # TRD: a failing source must not stop the other collectors
        logger.error(f"Karnataka collector failed: {e}")
        return []


def ensure_source_exists(supabase) -> str:
    """Ensure PIB Bengaluru source exists in sources table, return source_id."""
    result = (
        supabase.table("sources").select("id")
        .eq("name", SOURCE_NAME).eq("type", SOURCE_TYPE).limit(1).execute()
    )
    if result.data:
        return result.data[0]["id"]

    result = (
        supabase.table("sources").select("id")
        .eq("url", KARNATAKA_URL).limit(1).execute()
    )
    if result.data:
        return result.data[0]["id"]

    result = supabase.table("sources").insert({
        "name": SOURCE_NAME,
        "url": KARNATAKA_URL,
        "type": SOURCE_TYPE,
    }).execute()
    return result.data[0]["id"]


def store_items(supabase, releases: List[Dict], source_id: str):
    """Store releases into items table, skipping duplicates."""
    stored = 0
    skipped = 0

    for release in releases:
        url_hash = compute_url_hash(release["url"])

        existing = (
            supabase.table("items").select("id")
            .eq("url_hash", url_hash).limit(1).execute()
        )
        if existing.data:
            skipped += 1
            continue

        try:
            supabase.table("items").insert({
                "source_id": source_id,
                "url": release["url"],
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


def main(event=None, context=None):
    supabase = get_supabase_admin()
    source_id = ensure_source_exists(supabase)
    releases = fetch_karnataka_releases()
    store_items(supabase, releases, source_id)

    if releases:
        supabase.table("sources").update({
            "last_ok_at": datetime.now(timezone.utc).isoformat()
        }).eq("id", source_id).execute()


if __name__ == "__main__":
    main()
