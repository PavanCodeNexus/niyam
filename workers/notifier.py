"""
Notifier Worker - triggered by EventBridge every 5 minutes.
Finds users whose reading time is due (IST) and not yet sent today, builds a recap
of up to 5 unseen cards (affected rules first, then other rules, then interests),
saves the recap, and sends a Web Push notification if the user has a subscription.

Env flags for safe local testing:
  NOTIFIER_DRY_RUN=1            -> build/save recap but skip sending pushes
  NOTIFIER_FORCE_USER_ID=<uuid> -> process this user regardless of read_time window
"""

import os
import sys
import json
import logging
from datetime import datetime, time, timedelta, timezone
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
DUE_WINDOW_SECONDS = 300  # 5-minute timer window

# India Standard Time is a fixed UTC+5:30 offset (no DST)
IST = timezone(timedelta(hours=5, minutes=30))

PUSH_COPY = {
    "en": {
        "title": "Your Niyam recap is ready",
        "body_one": "1 card waiting for you",
        "body_many": "{count} cards waiting for you",
    },
    "kn": {
        "title": "ನಿಮ್ಮ ನಿಯಮ ಸಾರಾಂಶ ಸಿದ್ಧವಾಗಿದೆ",
        "body_one": "1 ಕಾರ್ಡ್ ನಿಮಗಾಗಿ ಕಾಯುತ್ತಿದೆ",
        "body_many": "{count} ಕಾರ್ಡ್‌ಗಳು ನಿಮಗಾಗಿ ಕಾಯುತ್ತಿವೆ",
    },
}


def _parse_time(value) -> Optional[time]:
    """Parse read_time from Supabase ('HH:MM' or 'HH:MM:SS') into a time object."""
    if value is None:
        return None
    if isinstance(value, time):
        return value
    try:
        return time.fromisoformat(str(value))
    except ValueError:
        return None


def is_due(user_read_time: Optional[time], now_ist: time) -> bool:
    """Return True if now_ist is within the 5-minute window around the user's read_time."""
    if user_read_time is None:
        return False
    user_secs = user_read_time.hour * 3600 + user_read_time.minute * 60 + user_read_time.second
    now_secs = now_ist.hour * 3600 + now_ist.minute * 60 + now_ist.second
    diff = abs(now_secs - user_secs)
    diff = min(diff, 86400 - diff)  # handle midnight wrap
    return diff <= DUE_WINDOW_SECONDS


def get_users_due_for_notification(supabase, now_ist: time, today_ist: str) -> List[Dict]:
    """Find users whose reading time is due and who have not received today's recap."""
    force_user_id = os.getenv("NOTIFIER_FORCE_USER_ID", "").strip()

    result = supabase.table("users").select("*").execute()
    users = result.data or []

    due_users = []
    for user in users:
        # Check if recap already created today (unique key on user_id, date)
        recap_check = (
            supabase.table("recaps").select("id")
            .eq("user_id", user["id"]).eq("date", today_ist).limit(1).execute()
        )
        if recap_check.data:
            continue  # Already sent today

        if force_user_id and user["id"] == force_user_id:
            due_users.append(user)
            continue

        user_time = _parse_time(user.get("read_time"))
        if is_due(user_time, now_ist):
            due_users.append(user)

    return due_users


def select_cards_for_user(supabase, user: Dict) -> List[str]:
    """Pick up to 5 unseen card ids:
    1. student alerts (alerts cards, only for profile=student)
    2. affected rules (rules whose affected_profiles include the user's profile)
    3. other rules
    4. cards matching the user's interests
    Cards already shown in any past recap are excluded.
    """
    # Seen cards from all previous recaps
    seen = set()
    past_recaps = supabase.table("recaps").select("card_ids").eq("user_id", user["id"]).execute()
    for recap in past_recaps.data or []:
        for cid in recap.get("card_ids") or []:
            seen.add(str(cid))

    # User's chosen interests
    user_interests = supabase.table("interests").select("name").eq("user_id", user["id"]).execute()
    interest_names = {i["name"] for i in (user_interests.data or [])}

    # Published candidate cards, newest first
    cards_res = (
        supabase.table("cards").select("id, interest, created_at")
        .eq("status", "published")
        .order("created_at", desc=True)
        .limit(200).execute()
    )
    cards = [c for c in (cards_res.data or []) if str(c["id"]) not in seen]
    if not cards:
        return []

    # Map card -> affected_profiles from linked source items, and remember
    # cards whose linked source is out of scope so they are never sent.
    card_ids = [c["id"] for c in cards]
    card_profiles: Dict[str, set] = {str(cid): set() for cid in card_ids}
    out_of_scope_cards: set = set()
    rel = (
        supabase.table("card_sources").select("card_id, item_id")
        .in_("card_id", card_ids).execute()
    )
    item_ids = list({row["item_id"] for row in (rel.data or [])})
    if item_ids:
        items_res = (
            supabase.table("items").select("id, affected_profiles, in_scope")
            .in_("id", item_ids).execute()
        )
        item_profiles = {}
        item_scope = {}
        for row in items_res.data or []:
            item_profiles[row["id"]] = set(row.get("affected_profiles") or [])
            item_scope[row["id"]] = row.get("in_scope", True) is not False
        for row in rel.data or []:
            card_profiles[str(row["card_id"])].update(item_profiles.get(row["item_id"], set()))
            if not item_scope.get(row["item_id"], True):
                out_of_scope_cards.add(str(row["card_id"]))

    user_profile = user.get("profile")

    student_alerts = []
    affected_rules = []
    other_rules = []
    interest_cards = []

    for card in cards:
        cid = str(card["id"])
        if cid in out_of_scope_cards:
            continue
        interest = card.get("interest")
        profiles = card_profiles.get(cid, set())

        if interest == "alerts":
            # Alerts are for students only, even if a legacy row selected alerts.
            if user_profile == "student":
                student_alerts.append(cid)
        elif interest == "rules":
            if user_profile and user_profile in profiles:
                affected_rules.append(cid)
            else:
                other_rules.append(cid)
        elif interest in interest_names:
            interest_cards.append(cid)

    ordered = student_alerts + affected_rules + other_rules + interest_cards
    # De-duplicate while preserving priority order
    final: List[str] = []
    for cid in ordered:
        if cid not in final:
            final.append(cid)
        if len(final) >= MAX_CARDS_PER_RECAP:
            break
    return final


def save_recap(supabase, user_id: str, card_ids: List[str], today_ist: str) -> Optional[str]:
    """Save recap to database (unique on user_id+date). Returns recap id or None."""
    try:
        result = supabase.table("recaps").insert({
            "user_id": user_id,
            "date": today_ist,
            "card_ids": card_ids,
        }).execute()
        return result.data[0]["id"] if result.data else None
    except Exception as e:
        # Unique violation means another run already created today's recap
        logger.warning(f"Could not save recap for user {user_id}: {e}")
        return None


def build_push_payload(user: Dict, recap_id: str, card_count: int) -> Dict:
    """Build the push payload in the user's saved language (English/Kannada)."""
    language = str(user.get("language") or "en").lower()
    copy = PUSH_COPY.get(language, PUSH_COPY["en"])
    body_template = copy["body_one"] if card_count == 1 else copy["body_many"]
    return {
        "title": copy["title"],
        "body": body_template.format(count=card_count),
        "recap_id": recap_id,
        "url": "/",
    }


def clear_push_subscription(supabase, user_id: str):
    """Drop a subscription that the push service reports as gone."""
    if supabase is None:
        return
    try:
        supabase.table("users").update({"push_subscription": None}).eq("id", user_id).execute()
        logger.info(f"Cleared expired push subscription for user {user_id}")
    except Exception as e:
        logger.error(f"Could not clear push subscription for user {user_id}: {e}")


def send_push_notification(user: Dict, recap_id: str, card_count: int, supabase=None) -> bool:
    """Send Web Push notification to user (JSON payload for the service worker)."""
    if os.getenv("NOTIFIER_DRY_RUN", "").strip() in ("1", "true", "yes"):
        logger.info(f"[DRY RUN] Skipping push for user {user['id']} (recap {recap_id})")
        return False

    if webpush is None:
        logger.warning("pywebpush not installed, skipping push")
        return False

    subscription = user.get("push_subscription")
    if not subscription:
        logger.info(f"User {user['id']} has no push subscription; recap saved without push")
        return False

    if not VAPID_PRIVATE_KEY:
        logger.warning("VAPID_PRIVATE_KEY not configured, skipping push")
        return False

    payload = build_push_payload(user, recap_id, card_count)

    try:
        webpush(
            subscription_info=subscription,
            data=json.dumps(payload),
            vapid_private_key=VAPID_PRIVATE_KEY,
            vapid_claims={"sub": f"mailto:{VAPID_EMAIL}"},
            ttl=3600,
        )
        logger.info(f"Push sent to user {user['id']}")
        return True
    except WebPushException as e:
        # 404/410 means the browser subscription is gone; stop trying it.
        if getattr(e, "status_code", None) in (404, 410):
            logger.warning(f"Expired push subscription for user {user['id']}: {e}")
            clear_push_subscription(supabase, user["id"])
        else:
            logger.error(f"Push failed for user {user['id']}: {e}")
        return False
    except Exception as e:
        logger.error(f"Push error for user {user['id']}: {e}")
        return False


def main(event=None, context=None):
    """Entry point for EventBridge-triggered notifier Lambda."""
    supabase = get_supabase_admin()

    now_ist_dt = datetime.now(IST)
    now_ist = now_ist_dt.time()
    today_ist = now_ist_dt.date().isoformat()

    logger.info(f"Starting notifier at {now_ist_dt.isoformat()} (IST date {today_ist})")

    due_users = get_users_due_for_notification(supabase, now_ist, today_ist)
    logger.info(f"Found {len(due_users)} users due for notification")

    recaps_saved = 0
    for user in due_users:
        card_ids = select_cards_for_user(supabase, user)
        if not card_ids:
            logger.info(f"No unseen cards for user {user['id']}")
            continue

        recap_id = save_recap(supabase, user["id"], card_ids, today_ist)
        if not recap_id:
            continue
        recaps_saved += 1
        send_push_notification(user, recap_id, len(card_ids), supabase=supabase)

    logger.info(f"Notifier completed: {recaps_saved} recaps saved")
    return {"due_users": len(due_users), "recaps_saved": recaps_saved}


if __name__ == "__main__":
    main()
