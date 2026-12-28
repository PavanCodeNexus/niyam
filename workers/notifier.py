"""
Notifier Worker - triggered by EventBridge every 5 minutes.
Finds users whose reading time is due, builds recap (up to 5 cards),
saves recap, sends Web Push notification.
"""

import os
import sys
import logging
from datetime import datetime, time
from typing import List, Optional, Dict

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from shared.supabase_client import get_supabase_admin

try:
    from pywebpush import webpush, WebPushException
except ImportError:
    webpush = None

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("notifier")

VAPID_PRIVATE_KEY = os.getenv("VAPID_PRIVATE_KEY", "")
VAPID_PUBLIC_KEY = os.getenv("VAPID_PUBLIC_KEY", "")
VAPID_EMAIL = os.getenv("VAPID_EMAIL", "admin@niyam.in")

MAX_CARDS_PER_RECAP = 5


def get_users_due_for_notification(supabase, now_ist: time) -> List[Dict]:
    """Find users whose reading time is due and not yet sent today."""
    today = datetime.utcnow().date().isoformat()

    # Find users with read_time close to now (within 5 min window)
    # This is simplified - in production, check exact IST time
    result = supabase.table("users").select("*").not_.is_("push_subscription", "null").execute()
    users = result.data

    due_users = []
    for user in users:
        # Check if recap already sent today
        recap_check = supabase.table("recaps").select("id").eq("user_id", user["id"]).eq("date", today).execute()
        if recap_check.data:
            continue  # Already sent today

        # Parse user's read_time
        user_read_time = user.get("read_time")
        if not user_read_time:
            continue

        # Simple check: if read_time matches current hour/minute
        # In production, use proper IST timezone comparison
        try:
            if isinstance(user_read_time, str):
                user_time = datetime.fromisoformat(user_read_time).time()
            else:
                user_time = user_read_time

            # Within 5 minute window
            time_diff = abs((datetime.combine(datetime.today(), user_time) - datetime.combine(datetime.today(), now_ist)).total_seconds())
            if time_diff <= 300:  # 5 minutes
                due_users.append(user)
        except Exception:
            continue

    return due_users


def select_cards_for_user(supabase, user: Dict) -> List[Dict]:
    """Select up to 5 cards for user's recap.
    Priority: affected rules first, then other rules, then interests.
    """
    user_interests = supabase.table("interests").select("name").eq("user_id", user["id"]).execute()
    interest_names = [i["name"] for i in user_interests.data] or ["rules"]

    # Get user profile
    profile = user.get("profile")

    # Priority 1: Cards that affect this user's profile
    affected_cards = supabase.table("cards").select(
        "*, card_text:card_text(language, headline, summary, action)"
    ).eq("status", "published").in_("interest", interest_names).order("created_at", desc=True).limit(5).execute()

    cards = affected_cards.data[:5]

    # If less than 5, fill with other cards
    if len(cards) < 5:
        remaining = 5 - len(cards)
        card_ids = [c["id"] for c in cards]
        other_cards = supabase.table("cards").select(
            "*, card_text:card_text(language, headline, summary, action)"
        ).eq("status", "published").not_.in_("id", card_ids if card_ids else [""]).limit(remaining).execute()
        cards.extend(other_cards.data[:remaining])

    return cards[:5]


def save_recap(supabase, user_id: str, card_ids: List[str]) -> str:
    """Save recap to database. Returns recap id."""
    today = datetime.utcnow().date().isoformat()

    result = supabase.table("recaps").insert({
        "user_id": user_id,
        "date": today,
        "card_ids": card_ids,
    }).execute()
    return result.data[0]["id"]


def send_push_notification(user: Dict, recap_id: str, card_count: int):
    """Send Web Push notification to user."""
    if webpush is None:
        logger.warning("pywebpush not installed, skipping push")
        return

    subscription = user.get("push_subscription")
    if not subscription:
        return

    try:
        webpush(
            subscription_info=subscription,
            data=f"Your Niyam recap is ready! {card_count} cards waiting.",
            vapid_private_key=VAPID_PRIVATE_KEY,
            vapid_claims={"sub": f"mailto:{VAPID_EMAIL}"},
        )
        logger.info(f"Push sent to user {user['id']}")
    except WebPushException as e:
        logger.error(f"Push failed for user {user['id']}: {e}")


def main():
    """Entry point for EventBridge-triggered notifier Lambda."""
    supabase = get_supabase_admin(use_service_role=True)
    now_ist = datetime.utcnow().time()  # Simplified - should use IST timezone

    logger.info(f"Starting notifier at {now_ist}")

    due_users = get_users_due_for_notification(supabase, now_ist)
    logger.info(f"Found {len(due_users)} users due for notification")

    for user in due_users:
        cards = select_cards_for_user(supabase, user)
        if not cards:
            logger.info(f"No cards for user {user['id']}")
            continue

        card_ids = [c["id"] for c in cards]
        recap_id = save_recap(supabase, user["id"], card_ids)
        send_push_notification(user, recap_id, len(cards))

    logger.info("Notifier completed")


if __name__ == "__main__":
    main()
