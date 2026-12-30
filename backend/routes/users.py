"""
User routes: POST /users, GET/PATCH/DELETE /users/me, PUT /users/me/push-subscription
Auth: Bearer device_token for users.
"""

from fastapi import APIRouter, HTTPException, Depends, Header
from typing import Optional, List
import hashlib
import uuid

from models.schemas import UserCreate, UserResponse, UserUpdate, PushSubscription, TokenResponse
from services.supabase_client import get_supabase_admin

router = APIRouter(prefix="/api/v1", tags=["users"])


def verify_token(authorization: Optional[str] = Header(None)) -> str:
    """Verify Bearer token and return user_id."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="No token provided")
    token = authorization.replace("Bearer ", "")
    token_hash = hashlib.sha256(token.encode()).hexdigest()

    supabase = get_supabase_admin()
    result = supabase.table("users").select("id").eq("token_hash", token_hash).execute()
    if not result.data:
        raise HTTPException(status_code=401, detail="Invalid token")
    return result.data[0]["id"]


@router.post("/users", response_model=TokenResponse)
async def create_user(user_data: UserCreate):
    """Create anonymous user, returns token."""
    supabase = get_supabase_admin()
    user_id = str(uuid.uuid4())
    token = str(uuid.uuid4())
    token_hash = hashlib.sha256(token.encode()).hexdigest()

    try:
        result = supabase.table("users").insert({
            "id": user_id,
            "token_hash": token_hash,
            "language": user_data.language,
            "profile": user_data.profile,
            "read_time": user_data.read_time,
        }).execute()

        if not result.data:
            raise HTTPException(status_code=400, detail="Failed to create user")

        # Insert interests
        for interest in user_data.interests:
            supabase.table("interests").insert({
                "user_id": user_id,
                "name": interest,
            }).execute()

        return {"token": token, "user_id": user_id}

    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


def _get_interests(supabase, user_id: str) -> List[str]:
    rows = supabase.table("interests").select("name").eq("user_id", user_id).execute().data or []
    return [row["name"] for row in rows]


def _serialize_user(supabase, user_row: dict) -> dict:
    return {**user_row, "interests": _get_interests(supabase, user_row["id"])}


@router.get("/users/me", response_model=UserResponse)
async def get_me(user_id: str = Depends(verify_token)):
    """Read own data, including selected interests."""
    supabase = get_supabase_admin()
    result = supabase.table("users").select("*").eq("id", user_id).limit(1).execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="User not found")
    return _serialize_user(supabase, result.data[0])


@router.patch("/users/me", response_model=UserResponse)
async def update_me(
    updates: UserUpdate,
    user_id: str = Depends(verify_token)
):
    """Update own data. Supplying `interests` replaces the user's interest list."""
    supabase = get_supabase_admin()
    update_data = updates.model_dump(exclude_unset=True)
    interests_provided = "interests" in update_data
    interests = update_data.pop("interests", None)
    if not update_data and not interests_provided:
        raise HTTPException(status_code=400, detail="No fields to update")

    if update_data:
        result = supabase.table("users").update(update_data).eq("id", user_id).execute()
        if not result.data:
            raise HTTPException(status_code=404, detail="User not found")
        user_row = result.data[0]
    else:
        result = supabase.table("users").select("*").eq("id", user_id).limit(1).execute()
        if not result.data:
            raise HTTPException(status_code=404, detail="User not found")
        user_row = result.data[0]

    if interests_provided:
        supabase.table("interests").delete().eq("user_id", user_id).execute()
        for interest in interests or []:
            supabase.table("interests").insert({
                "user_id": user_id,
                "name": interest,
            }).execute()

    return _serialize_user(supabase, user_row)


@router.delete("/users/me")
async def delete_me(user_id: str = Depends(verify_token)):
    """Delete own data (privacy requirement)."""
    supabase = get_supabase_admin()
    result = supabase.table("users").delete().eq("id", user_id).execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User data deleted"}


@router.put("/users/me/push-subscription")
async def save_push_subscription(
    subscription: PushSubscription,
    user_id: str = Depends(verify_token)
):
    """Save Web Push subscription."""
    supabase = get_supabase_admin()
    result = supabase.table("users").update({
        "push_subscription": subscription.model_dump()
    }).eq("id", user_id).execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "Push subscription saved"}
