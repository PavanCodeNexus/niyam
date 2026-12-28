"""
Recap routes: GET /recaps/today, POST /recaps/{id}/events
Auth: Bearer device_token.
"""

from fastapi import APIRouter, HTTPException, Depends, Header
from typing import List

from models.schemas import RecapToday, CardInRecap, CardEvent
from services.supabase_client import get_supabase

router = APIRouter(prefix="/api/v1", tags=["recaps"])


def verify_token(authorization: Optional[str] = Header(None)) -> str:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="No token provided")
    token = authorization.replace("Bearer ", "")
    import hashlib
    token_hash = hashlib.sha256(token.encode()).hexdigest()

    supabase = get_supabase()
    result = supabase.table("users").select("id").eq("token_hash", token_hash).execute()
    if not result.data:
        raise HTTPException(status_code=401, detail="Invalid token")
    return result.data[0]["id"]


@router.get("/recaps/today", response_model=RecapToday)
async def get_today_recap(user_id: str = Depends(verify_token)):
    """Return today's cards for the user."""
    supabase = get_supabase()
    from datetime import date
    today = date.today().isoformat()

    recap = supabase.table("recaps").select("*").eq("user_id", user_id).eq("date", today).single().execute()
    if not recap.data:
        return {"id": "", "date": today, "cards": []}

    card_ids = recap.data.get("card_ids", [])
    if not card_ids:
        return {"id": recap.data["id"], "date": today, "cards": []}

    # Fetch cards with text (English default, could be user's language)
    cards = []
    for card_id in card_ids:
        card = supabase.table("cards").select("*").eq("id", card_id).eq("status", "published").single().execute()
        if not card.data:
            continue

        # Get English text by default; in production use user's language
        text = supabase.table("card_text").select("*").eq("card_id", card_id).eq("language", "en").single().execute()
        sources = supabase.table("card_sources").select("item_id").eq("card_id", card_id).execute()

        source_list = []
        for src in sources.data or []:
            item = supabase.table("items").select("url, title").eq("id", src["item_id"]).single().execute()
            if item.data:
                source_list.append({"name": item.data.get("title", "Source"), "url": item.data.get("url", "")})

        cards.append(CardInRecap(
            id=card.data["id"],
            stage=card.data["stage"],
            headline=text.data["headline"] if text.data else "",
            summary=text.data["summary"] if text.data else "",
            affects_you=card.data.get("affects", "maybe"),
            reason=card.data.get("affects_you_reason"),
            sources=source_list,
        ))

    return {
        "id": recap.data["id"],
        "date": today,
        "cards": cards,
    }


@router.post("/recaps/{recap_id}/events")
async def recap_event(
    recap_id: str,
    event: CardEvent,
    user_id: str = Depends(verify_token)
):
    """Record opened or completed event on a recap."""
    supabase = get_supabase()

    # Verify recap belongs to user
    recap = supabase.table("recaps").select("id").eq("id", recap_id).eq("user_id", user_id).single().execute()
    if not recap.data:
        raise HTTPException(status_code=404, detail="Recap not found")

    update_data = {}
    if event.event == "opened":
        update_data["opened_at"] = "now()"
    elif event.event == "completed":
        update_data["completed_at"] = "now()"

    supabase.table("recaps").update(update_data).eq("id", recap_id).execute()
    return {"message": f"Recap {event.event} recorded"}
