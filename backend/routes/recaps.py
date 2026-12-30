"""
Recap routes: GET /recaps/today, POST /recaps/{id}/events
Auth: Bearer device_token.
"""

from datetime import date, datetime, timezone
from fastapi import APIRouter, HTTPException, Depends, Header
from typing import List, Optional

from models.schemas import RecapToday, CardInRecap, CardEvent
from services.supabase_client import get_supabase_admin

router = APIRouter(prefix="/api/v1", tags=["recaps"])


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


@router.get("/recaps/today", response_model=RecapToday)
async def get_today_recap(user_id: str = Depends(verify_token)):
    """Return today's cards for the user."""
    supabase = get_supabase_admin()
    today = date.today().isoformat()

    recap = first_row(
        supabase.table("recaps").select("*")
        .eq("user_id", user_id).eq("date", today).limit(1).execute()
    )
    if not recap:
        return {"id": "", "date": today, "cards": []}

    card_ids = recap.get("card_ids") or []
    if not card_ids:
        return {"id": recap["id"], "date": today, "cards": []}

    # Get user's language preference
    user_row = first_row(supabase.table("users").select("language").eq("id", user_id).limit(1).execute())
    language = (user_row or {}).get("language", "en")

    cards = []
    for card_id in card_ids:
        card = first_row(
            supabase.table("cards").select("*")
            .eq("id", card_id).eq("status", "published").limit(1).execute()
        )
        if not card:
            continue

        # Card text in the user's language (fall back to English)
        text = first_row(
            supabase.table("card_text").select("*")
            .eq("card_id", card_id).eq("language", language).limit(1).execute()
        ) or first_row(
            supabase.table("card_text").select("*")
            .eq("card_id", card_id).eq("language", "en").limit(1).execute()
        )

        # Linked source items (also grab the "affects you" reason from the item)
        sources_rel = supabase.table("card_sources").select("item_id").eq("card_id", card_id).execute()
        source_list = []
        reason = None
        for src in sources_rel.data or []:
            item = first_row(
                supabase.table("items").select("url, title, affects_you_reason")
                .eq("id", src["item_id"]).limit(1).execute()
            )
            if item:
                source_list.append({"name": item.get("title", "Source"), "url": item.get("url", "")})
                if reason is None and item.get("affects_you_reason"):
                    reason = item["affects_you_reason"]

        cards.append(CardInRecap(
            id=card["id"],
            stage=card["stage"],
            headline=text["headline"] if text else "",
            summary=text["summary"] if text else "",
            affects_you=card.get("affects", "maybe"),
            reason=reason,
            sources=source_list,
        ))

    return {"id": recap["id"], "date": today, "cards": cards}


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
