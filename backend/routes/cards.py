"""
Card routes: GET /cards/{id}, POST /cards/{id}/report
Auth: Bearer device_token.
"""

from fastapi import APIRouter, HTTPException, Depends, Header
from typing import List, Optional

from models.schemas import CardDetail, CardReport
from services.supabase_client import get_supabase_admin

router = APIRouter(prefix="/api/v1", tags=["cards"])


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


@router.get("/cards/{card_id}", response_model=CardDetail)
async def get_card(card_id: str, user_id: str = Depends(verify_token)):
    """Return card, sources and history."""
    supabase = get_supabase_admin()

    card = first_row(
        supabase.table("cards").select("*").eq("id", card_id).limit(1).execute()
    )
    if not card:
        raise HTTPException(status_code=404, detail="Card not found")

    # Use user's language, fall back to English
    user_row = first_row(supabase.table("users").select("language").eq("id", user_id).limit(1).execute())
    language = (user_row or {}).get("language", "en")
    text = first_row(
        supabase.table("card_text").select("*").eq("card_id", card_id).eq("language", language).limit(1).execute()
    ) or first_row(
        supabase.table("card_text").select("*").eq("card_id", card_id).eq("language", "en").limit(1).execute()
    )

    # Get sources
    sources_rel = supabase.table("card_sources").select("item_id").eq("card_id", card_id).execute()
    sources = []
    for src in sources_rel.data or []:
        item = first_row(
            supabase.table("items").select("url, title").eq("id", src["item_id"]).limit(1).execute()
        )
        if item:
            sources.append({"name": item.get("title", "Source"), "url": item.get("url", "")})

    # Get history
    history = supabase.table("card_history").select("*").eq("card_id", card_id).order("changed_at", desc=True).execute()

    return {
        "id": card["id"],
        "interest": card["interest"],
        "region": card["region"],
        "stage": card["stage"],
        "affects": card.get("affects", "maybe"),
        "effective_date": card.get("effective_date"),
        "status": card["status"],
        "headline": text["headline"] if text else "",
        "summary": text["summary"] if text else "",
        "action": text.get("action") if text else None,
        "language": text["language"] if text else "en",
        "sources": sources,
        "history": history.data or [],
    }


@router.post("/cards/{card_id}/report")
async def report_card(card_id: str, report: CardReport, user_id: str = Depends(verify_token)):
    """User reports a mistake on a card."""
    supabase = get_supabase_admin()

    # Verify card exists
    card = first_row(
        supabase.table("cards").select("id").eq("id", card_id).limit(1).execute()
    )
    if not card:
        raise HTTPException(status_code=404, detail="Card not found")

    # Log the report
    try:
        supabase.table("card_reports").insert({
            "card_id": card_id,
            "user_id": user_id,
            "reason": report.reason,
        }).execute()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Could not save report: {e}")

    # Move card back to reported for admin review
    supabase.table("cards").update({
        "stage": "reported",
        "status": "pending_review",
    }).eq("id", card_id).execute()

    return {"message": "Report logged, card sent for review"}
