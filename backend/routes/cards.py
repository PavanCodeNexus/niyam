"""
Card routes: GET /cards/{id}, POST /cards/{id}/report
Auth: Bearer device_token.
"""

from fastapi import APIRouter, HTTPException, Depends, Header
from typing import List

from models.schemas import CardDetail, CardReport
from services.supabase_client import get_supabase

router = APIRouter(prefix="/api/v1", tags=["cards"])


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


@router.get("/cards/{card_id}", response_model=CardDetail)
async def get_card(card_id: str, user_id: str = Depends(verify_token)):
    """Return card, sources and history."""
    supabase = get_supabase()

    card = supabase.table("cards").select("*").eq("id", card_id).single().execute()
    if not card.data:
        raise HTTPException(status_code=404, detail="Card not found")

    # Get English text (default - use user language in production)
    text = supabase.table("card_text").select("*").eq("card_id", card_id).eq("language", "en").single().execute()

    # Get sources
    sources_rel = supabase.table("card_sources").select("item_id").eq("card_id", card_id).execute()
    sources = []
    for src in sources_rel.data or []:
        item = supabase.table("items").select("url, title").eq("id", src["item_id"]).single().execute()
        if item.data:
            sources.append({"name": item.data.get("title", "Source"), "url": item.data.get("url", "")})

    # Get history
    history = supabase.table("card_history").select("*").eq("card_id", card_id).order("changed_at", desc=True).execute()

    return {
        "id": card.data["id"],
        "interest": card.data["interest"],
        "region": card.data["region"],
        "stage": card.data["stage"],
        "affects": card.data.get("affects", "maybe"),
        "effective_date": card.data.get("effective_date"),
        "status": card.data["status"],
        "headline": text.data["headline"] if text.data else "",
        "summary": text.data["summary"] if text.data else "",
        "action": text.data.get("action") if text.data else None,
        "language": text.data["language"] if text.data else "en",
        "sources": sources,
        "history": history.data or [],
    }


@router.post("/cards/{card_id}/report")
async def report_card(card_id: str, report: CardReport, user_id: str = Depends(verify_token)):
    """User reports a mistake on a card."""
    supabase = get_supabase()

    # Verify card exists
    card = supabase.table("cards").select("id").eq("id", card_id).single().execute()
    if not card.data:
        raise HTTPException(status_code=404, detail="Card not found")

    # Log the report
    supabase.table("card_reports").insert({
        "card_id": card_id,
        "user_id": user_id,
        "reason": report.reason,
    }).execute()

    # Move card back to reported for admin review
    supabase.table("cards").update({
        "stage": "reported",
        "status": "pending_review",
    }).eq("id", card_id).execute()

    return {"message": "Report logged, card sent for review"}
