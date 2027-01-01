"""
Recap routes: GET /recaps/today, GET /recaps, GET /recaps/{date},
POST /recaps/{id}/events. Auth: Bearer device_token.
"""

from datetime import date, datetime, timezone, timedelta
from fastapi import APIRouter, HTTPException, Depends, Header, Query
from typing import List, Optional

from models.schemas import RecapToday, RecapSummary, CardInRecap, CardEvent
from services.source_names import resolve_source_names
from services.supabase_client import get_supabase_admin

router = APIRouter(prefix="/api/v1", tags=["recaps"])

IST = timezone(timedelta(hours=5, minutes=30))

CARD_EMBED = (
    "*, card_text(*), "
    "card_sources(item_id, items(id, url, title, source_id, affects_you_reason, affected_profiles))"
)
RECAP_EMBED = "*, users(language, profile)"


def today_ist() -> str:
    """Recap days follow IST, matching the notifier's read_time schedule."""
    return datetime.now(IST).date().isoformat()


def verify_token(authorization: Optional[str] = Header(None)) -> str:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="No token provided")
    token = authorization.replace("Bearer ", "")
    import hashlib
    token_hash = hashlib.sha256(token.encode()).hexdigest()

    supabase = get_supabase_admin()
    result = supabase.table("users").select("id").eq("token_hash", token_hash).limit(1).execute()
    if not result.data:
        raise HTTPException(status_code=401, detail="Invalid token")
    return result.data[0]["id"]


def first_row(result):
    """Return first row of a supabase result or None (avoids .single() crash on 0 rows)."""
    return result.data[0] if result.data else None


def affects_for_user(card_affects: str, affected_profiles, user_profile) -> str:
    """Answer 'does it affect me?' for this user, not for everyone in general."""
    profiles = set(affected_profiles or [])
    if profiles:
        if user_profile and user_profile in profiles:
            return "yes"
        return "no" if user_profile else "maybe"
    return card_affects if card_affects in ("yes", "no", "maybe") else "maybe"


def _text_for(card: dict, language: str):
    texts = card.get("card_text") or []
    chosen = next((t for t in texts if t.get("language") == language), None)
    if chosen is None:
        chosen = next((t for t in texts if t.get("language") == "en"), None)
    return chosen


def _recap_payload(supabase, recap: dict) -> dict:
    """Hydrate a saved recap row (with embedded user + cards) in the user's language."""
    recap_date = str(recap.get("date") or "")
    card_ids = recap.get("card_ids") or []
    if not card_ids:
        return {"id": recap["id"], "date": recap_date, "cards": []}

    user_info = recap.get("users") or {}
    if isinstance(user_info, list):
        user_info = user_info[0] if user_info else {}
    language = user_info.get("language", "en")
    user_profile = user_info.get("profile")

    # One embedded query loads published cards, both language texts and sources.
    rows = (
        supabase.table("cards").select(CARD_EMBED)
        .in_("id", card_ids).eq("status", "published").execute().data or []
    )
    cards_by_id = {row["id"]: row for row in rows}
    linked_items = [
        rel.get("items") or {}
        for row in rows
        for rel in (row.get("card_sources") or [])
    ]
    source_names = resolve_source_names(supabase, linked_items)

    cards = []
    for card_id in card_ids:
        card = cards_by_id.get(card_id)
        if not card:
            continue
        text = _text_for(card, language)

        source_list = []
        reason = None
        affected_profiles = set()
        for rel in card.get("card_sources") or []:
            item = rel.get("items") or {}
            if not item:
                continue
            source_name = source_names.get(item.get("source_id")) or "Source"
            source_list.append({"name": source_name, "url": item.get("url") or ""})
            if reason is None and item.get("affects_you_reason"):
                reason = item["affects_you_reason"]
            affected_profiles.update(item.get("affected_profiles") or [])

        cards.append(CardInRecap(
            id=card["id"],
            interest=card.get("interest", "general"),
            region=card.get("region", "central"),
            stage=card["stage"],
            headline=text["headline"] if text else "",
            summary=text["summary"] if text else "",
            affects_you=affects_for_user(card.get("affects", "maybe"), affected_profiles, user_profile),
            reason=reason,
            sources=source_list,
        ))

    return {"id": recap["id"], "date": recap_date, "cards": cards}


@router.get("/recaps/today", response_model=RecapToday)
async def get_today_recap(user_id: str = Depends(verify_token)):
    """Return today's cards for the user."""
    supabase = get_supabase_admin()
    today = today_ist()

    recap = first_row(
        supabase.table("recaps").select(RECAP_EMBED)
        .eq("user_id", user_id).eq("date", today).limit(1).execute()
    )
    if not recap:
        return {"id": "", "date": today, "cards": []}

    return _recap_payload(supabase, recap)


@router.get("/recaps", response_model=List[RecapSummary])
async def list_recaps(
    limit: int = Query(10, ge=1, le=30),
    user_id: str = Depends(verify_token),
):
    """List saved recaps, newest first (for the Home 'past recaps' list)."""
    supabase = get_supabase_admin()
    rows = supabase.table("recaps").select("id,date,card_ids,opened_at,completed_at") \
        .eq("user_id", user_id).order("date", desc=True).limit(limit).execute().data or []
    return [
        RecapSummary(
            id=row["id"],
            date=str(row["date"]),
            card_count=len(row.get("card_ids") or []),
            opened_at=row.get("opened_at"),
            completed_at=row.get("completed_at"),
        )
        for row in rows
    ]


@router.get("/recaps/{recap_date}", response_model=RecapToday)
async def get_recap_by_date(recap_date: str, user_id: str = Depends(verify_token)):
    """Return the user's recap for a specific date (YYYY-MM-DD)."""
    try:
        parsed = date.fromisoformat(recap_date)
    except ValueError:
        raise HTTPException(status_code=400, detail="date must be YYYY-MM-DD")

    supabase = get_supabase_admin()
    recap = first_row(
        supabase.table("recaps").select(RECAP_EMBED)
        .eq("user_id", user_id).eq("date", parsed.isoformat()).limit(1).execute()
    )
    if not recap:
        raise HTTPException(status_code=404, detail="Recap not found")

    return _recap_payload(supabase, recap)


@router.post("/recaps/{recap_id}/events")
async def recap_event(
    recap_id: str,
    event: CardEvent,
    user_id: str = Depends(verify_token)
):
    """Record opened or completed event on a recap."""
    supabase = get_supabase_admin()

    # Verify recap belongs to user
    recap = first_row(
        supabase.table("recaps").select("id")
        .eq("id", recap_id).eq("user_id", user_id).limit(1).execute()
    )
    if not recap:
        raise HTTPException(status_code=404, detail="Recap not found")

    now = datetime.now(timezone.utc).isoformat()
    update_data = {}
    if event.event == "opened":
        update_data["opened_at"] = now
    elif event.event == "completed":
        update_data["completed_at"] = now

    supabase.table("recaps").update(update_data).eq("id", recap_id).execute()
    return {"message": f"Recap {event.event} recorded"}
