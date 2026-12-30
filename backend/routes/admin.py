"""
Admin routes: GET /admin/queue, PATCH /admin/cards/{id}
Auth: Supabase Auth token with admin role.
"""

from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Depends, Header
from typing import Optional, Literal

from models.schemas import AdminCardAction
from services.supabase_client import get_supabase_admin

router = APIRouter(prefix="/api/v1/admin", tags=["admin"])

STAGE_ORDER = ["reported", "announced", "proposed", "passed", "notified", "in_force", "changed", "withdrawn"]
# Source types considered official per RULES.md rule 3
OFFICIAL_SOURCE_TYPES = {"pib", "karnataka_release", "gazette"}


def first_row(result):
    """Return first row of a supabase result or None (avoids .single() crash on 0 rows)."""
    return result.data[0] if result.data else None


def verify_admin(authorization: Optional[str] = Header(None)) -> str:
    """Verify Supabase Auth token with admin role."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="No admin token provided")

    token = authorization.replace("Bearer ", "")
    supabase = get_supabase_admin()

    try:
        user = supabase.auth.get_user(token)
        if not user or not user.user:
            raise HTTPException(status_code=401, detail="Invalid admin token")

        # Admin role is stored in app_metadata (cannot be self-assigned by users)
        app_metadata = user.user.app_metadata or {}
        user_metadata = user.user.user_metadata or {}
        if app_metadata.get("role") != "admin" and user_metadata.get("role") != "admin":
            raise HTTPException(status_code=403, detail="Not admin")

        return user.user.id
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid admin token")


def has_official_source(supabase, card_id: str) -> bool:
    """Return True if any linked item comes from an official source type."""
    rel = supabase.table("card_sources").select("item_id").eq("card_id", card_id).execute()
    for row in rel.data or []:
        item = first_row(
            supabase.table("items").select("source_id").eq("id", row["item_id"]).limit(1).execute()
        )
        if not item:
            continue
        src = first_row(
            supabase.table("sources").select("type").eq("id", item["source_id"]).limit(1).execute()
        )
        if src and src.get("type") in OFFICIAL_SOURCE_TYPES:
            return True
    return False


@router.get("/queue")
async def admin_queue(admin_user_id: str = Depends(verify_admin)):
    """Return cards waiting for admin review."""
    supabase = get_supabase_admin()
    cards = supabase.table("cards").select("*").eq("status", "pending_review").order("created_at", desc=True).execute()
    queue = []
    for card in cards.data or []:
        texts = supabase.table("card_text").select("*").eq("card_id", card["id"]).execute()
        rel = supabase.table("card_sources").select("item_id").eq("card_id", card["id"]).execute()
        sources = []
        for row in rel.data or []:
            item = first_row(
                supabase.table("items").select("id, title, url, source_id").eq("id", row["item_id"]).limit(1).execute()
            )
            if item:
                sources.append(item)
        queue.append({**card, "card_text": texts.data or [], "sources": sources})
    return queue


@router.patch("/cards/{card_id}")
async def admin_review_card(
    card_id: str,
    action: AdminCardAction,
    admin_user_id: str = Depends(verify_admin)
):
    """Approve, edit, or reject a card."""
    supabase = get_supabase_admin()

    # Get current card
    card = first_row(
        supabase.table("cards").select("*").eq("id", card_id).limit(1).execute()
    )
    if not card:
        raise HTTPException(status_code=404, detail="Card not found")

    old_stage = card["stage"]
    old_status = card["status"]

    # Determine new stage / status
    if action.action == "reject":
        new_stage = "withdrawn"
        new_status = "rejected"
    elif action.action == "approve":
        if action.new_stage:
            new_stage = action.new_stage
        else:
            # Auto-advance one step in the stage track
            idx = STAGE_ORDER.index(old_stage) if old_stage in STAGE_ORDER else 0
            new_stage = STAGE_ORDER[min(idx + 1, len(STAGE_ORDER) - 1)]
        new_status = "published"
    elif action.action == "edit":
        new_stage = action.new_stage or old_stage
        new_status = old_status
    else:
        raise HTTPException(status_code=400, detail="Invalid action")

    # RULES.md rule 3: Only an official source can move a card past "reported"
    moving_past_reported = old_stage == "reported" and new_stage != "reported"
    if moving_past_reported and not has_official_source(supabase, card_id):
        raise HTTPException(
            status_code=400,
            detail="Cannot move past 'reported' without an official source (PIB / Karnataka release / Gazette)",
        )

    # Update card (only columns that exist on cards)
    supabase.table("cards").update({
        "stage": new_stage,
        "status": new_status,
    }).eq("id", card_id).execute()

    # Update English card_text if headline/summary edited
    text_updates = {}
    if action.headline:
        text_updates["headline"] = action.headline
    if action.summary:
        text_updates["summary"] = action.summary
    if text_updates:
        supabase.table("card_text").update(text_updates).eq("card_id", card_id).eq("language", "en").execute()

    # Log history
    supabase.table("card_history").insert({
        "card_id": card_id,
        "old_stage": old_stage,
        "new_stage": new_stage,
        "changed_at": datetime.now(timezone.utc).isoformat(),
        "changed_by": admin_user_id,
    }).execute()

    return {"message": f"Card {card_id} {action.action}d", "new_stage": new_stage, "status": new_status}
