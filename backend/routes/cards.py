"""
Card routes: GET /cards/important, GET /cards/{id}, POST /cards/{id}/report
Auth: Bearer device_token.
"""

from fastapi import APIRouter, HTTPException, Depends, Header
from typing import List, Optional

from models.schemas import CardDetail, CardReport, ImportantNews
from routes.recaps import affects_for_user, today_ist
from services.source_names import resolve_source_names
from services.supabase_client import get_supabase_admin

router = APIRouter(prefix="/api/v1", tags=["cards"])

CARD_DETAIL_EMBED = (
    "*, card_text(*), "
    "card_sources(item_id, items(id, url, title, source_id, affects_you_reason, affected_profiles)), "
    "card_history(*)"
)

IMPORTANT_LIMIT = 5
IMPORTANT_CARD_EMBED = (
    "*, card_text(language, headline, summary), "
    "card_sources(item_id, items(id, url, source_id, affects_you_reason, affected_profiles, in_scope))"
)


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


def _text_for(card: dict, language: str):
    texts = card.get("card_text") or []
    chosen = next((t for t in texts if t.get("language") == language), None)
    if chosen is None:
        chosen = next((t for t in texts if t.get("language") == "en"), None)
    return chosen


def important_cards_for_user(
    supabase,
    user_id: str,
    today: Optional[str] = None,
    limit: int = IMPORTANT_LIMIT,
) -> dict:
    """Published, in-scope extra cards not in today's recap, newest first.

    Personalized to the user's saved interests. Rules are always eligible
    (matching recap selection) and student alerts are auto-included only for
    `profile = student`; alerts are never shown to other profiles.
    """
    today_str = today or today_ist()
    user = first_row(
        supabase.table("users").select("language, profile").eq("id", user_id).limit(1).execute()
    ) or {}
    language = user.get("language", "en")
    user_profile = user.get("profile")

    interest_rows = (
        supabase.table("interests").select("name").eq("user_id", user_id).execute().data or []
    )
    selected_interests = {row["name"] for row in interest_rows if row.get("name")}
    allowed_interests = {"rules", *selected_interests}
    if user_profile == "student":
        allowed_interests.add("alerts")

    recap = first_row(
        supabase.table("recaps").select("card_ids")
        .eq("user_id", user_id).eq("date", today_str).limit(1).execute()
    ) or {}
    todays_card_ids = {str(cid) for cid in (recap.get("card_ids") or [])}

    rows = (
        supabase.table("cards").select(IMPORTANT_CARD_EMBED)
        .eq("status", "published")
        .in_("interest", sorted(allowed_interests))
        .order("created_at", desc=True)
        .limit(100).execute().data or []
    )

    eligible = []
    for card in rows:
        if str(card.get("id")) in todays_card_ids:
            continue
        if card.get("interest") == "alerts" and user_profile != "student":
            continue
        items = [
            rel.get("items") or {}
            for rel in (card.get("card_sources") or [])
        ]
        if any(item.get("in_scope") is False for item in items if item):
            continue
        eligible.append((card, items))
        if len(eligible) >= limit:
            break

    linked_items = [item for _, items in eligible for item in items if item]
    source_names = resolve_source_names(supabase, linked_items)

    cards = []
    for card, items in eligible:
        text = _text_for(card, language)
        source_list = []
        reason = None
        affected_profiles = set()
        for item in items:
            if not item:
                continue
            source_name = source_names.get(item.get("source_id")) or "Source"
            source_list.append({"name": source_name, "url": item.get("url") or ""})
            if reason is None and item.get("affects_you_reason"):
                reason = item["affects_you_reason"]
            affected_profiles.update(item.get("affected_profiles") or [])

        cards.append({
            "id": card["id"],
            "interest": card.get("interest", "general"),
            "region": card.get("region", "central"),
            "stage": card["stage"],
            "headline": text["headline"] if text else "",
            "summary": text["summary"] if text else "",
            "affects_you": affects_for_user(
                card.get("affects", "maybe"), affected_profiles, user_profile
            ),
            "reason": reason,
            "sources": source_list,
        })

    return {"cards": cards}


@router.get("/cards/important", response_model=ImportantNews)
async def get_important_cards(user_id: str = Depends(verify_token)):
    """Read extra published cards below today's recap (no schema changes)."""
    supabase = get_supabase_admin()
    return important_cards_for_user(supabase, user_id)


@router.get("/cards/{card_id}", response_model=CardDetail)
async def get_card(card_id: str, user_id: str = Depends(verify_token)):
    """Return card, sources and history (two embedded queries total)."""
    supabase = get_supabase_admin()

    card = first_row(
        supabase.table("cards").select(CARD_DETAIL_EMBED)
        .eq("id", card_id).limit(1).execute()
    )
    if not card:
        raise HTTPException(status_code=404, detail="Card not found")

    # User's language + profile answer "does it affect me?" for this person.
    user_row = first_row(
        supabase.table("users").select("language, profile").eq("id", user_id).limit(1).execute()
    ) or {}
    language = user_row.get("language", "en")
    user_profile = user_row.get("profile")
    text = _text_for(card, language)

    card_items = [
        (rel.get("items") or {})
        for rel in (card.get("card_sources") or [])
    ]
    source_names = resolve_source_names(supabase, card_items)

    sources = []
    reason = None
    affected_profiles = set()
    for item in card_items:
        if not item:
            continue
        source_name = source_names.get(item.get("source_id")) or "Source"
        sources.append({"name": source_name, "url": item.get("url") or ""})
        if reason is None and item.get("affects_you_reason"):
            reason = item["affects_you_reason"]
        affected_profiles.update(item.get("affected_profiles") or [])

    profiles = set(affected_profiles)
    if profiles:
        if user_profile and user_profile in profiles:
            affects = "yes"
        else:
            affects = "no" if user_profile else "maybe"
    else:
        affects = card.get("affects", "maybe")

    history = sorted(
        card.get("card_history") or [],
        key=lambda row: row.get("changed_at") or "",
        reverse=True,
    )

    return {
        "id": card["id"],
        "interest": card["interest"],
        "region": card["region"],
        "stage": card["stage"],
        "affects": affects,
        "effective_date": card.get("effective_date"),
        "status": card["status"],
        "headline": text["headline"] if text else "",
        "summary": text["summary"] if text else "",
        "action": text.get("action") if text else None,
        "language": text["language"] if text else "en",
        "sources": sources,
        "history": history,
        "reason": reason,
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
