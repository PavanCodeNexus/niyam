"""
Admin routes: GET /admin/queue, PATCH /admin/cards/{id}
Auth: Supabase Auth token with admin role.
"""

from fastapi import APIRouter, HTTPException, Depends, Header
from typing import Optional, Literal

from models.schemas import AdminCardAction
from services.supabase_client import get_supabase_admin

router = APIRouter(prefix="/api/v1/admin", tags=["admin"])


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

        # Check admin role (in production, check app_metadata or custom claims)
        user_metadata = user.user.user_metadata or {}
        if user_metadata.get("role") != "admin":
            raise HTTPException(status_code=403, detail="Not admin")

        return user.user.id
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid admin token")


@router.get("/queue")
async def admin_queue(admin_user_id: str = Depends(verify_admin)):
    """Return cards waiting for admin review."""
    supabase = get_supabase_admin()
    cards = supabase.table("cards").select(
        "*, card_text:card_text(*), card_sources:card_sources(*), items:card_sources(items(*))"
    ).eq("status", "pending_review").order("created_at", desc=True).execute()
    return cards.data or []


@router.patch("/cards/{card_id}")
async def admin_review_card(
    card_id: str,
    action: AdminCardAction,
    admin_user_id: str = Depends(verify_admin)
):
    """Approve, edit, or reject a card."""
    supabase = get_supabase_admin()

    # Get current card
    card = supabase.table("cards").select("*").eq("id", card_id).single().execute()
    if not card.data:
        raise HTTPException(status_code=404, detail="Card not found")

    old_stage = card.data["stage"]

    # RULES.md: Only an official source can move a card past "reported"
    if card.data["stage"] == "reported" and action.action == "approve" and not card.data.get("official_source_confirmed"):
        raise HTTPException(
            status_code=400,
            detail="Cannot move past 'reported' without official source confirmation"
        )

    # Determine new stage
    stage_order = ["reported", "announced", "proposed", "passed", "notified", "in_force", "changed", "withdrawn"]

    if action.action == "reject":
        new_stage = "withdrawn"
        new_status = "rejected"
    elif action.action == "approve" and action.new_stage:
        new_stage = action.new_stage
        new_status = "published" if new_stage in ("in_force", "passed") else "proposed"
    elif action.action == "edit" and action.new_stage:
        new_stage = action.new_stage
        new_status = card.data["status"]
    else:
        raise HTTPException(status_code=400, detail="Invalid action or missing new_stage")

    # Update card
    update_data = {
        "stage": new_stage,
        "status": new_status,
    }
    if action.headline:
        update_data["headline"] = action.headline  # Stored in card_text instead
    if action.summary:
        update_data["summary"] = action.summary

    supabase.table("cards").update(update_data).eq("id", card_id).execute()

    # Update card_text if headline/summary changed
    if action.headline or action.summary:
        supabase.table("card_text").update({
            "headline": action.headline,
            "summary": action.summary,
        }).eq("card_id", card_id).eq("language", "en").execute()

    # Log history
    supabase.table("card_history").insert({
        "card_id": card_id,
        "old_stage": old_stage,
        "new_stage": new_stage,
        "changed_at": "now()",
        "changed_by": admin_user_id,
    }).execute()

    return {"message": f"Card {card_id} {action.action}d", "new_stage": new_stage, "status": new_status}
