"""
Pydantic schemas for API request/response validation.
Matches API.md endpoint contracts.
"""

from pydantic import BaseModel, Field, field_validator
from typing import List, Optional, Literal
from datetime import time, date

# Selectable user interests. "alerts" is server-assigned and auto-shown to
# student profiles, so users cannot save it as an interest.
VALID_USER_INTERESTS = {"rules", "general", "politics", "sports", "tech", "entertainment"}


# --- Users ---

class UserCreate(BaseModel):
    language: Literal["en", "kn"] = "en"
    interests: List[str] = Field(default_factory=list)
    profile: Optional[Literal["rider", "student", "rural"]] = None
    read_time: str  # HH:MM format

    @field_validator("read_time")
    @classmethod
    def validate_read_time(cls, v):
        try:
            parts = v.split(":")
            if len(parts) != 2:
                raise ValueError("read_time must be HH:MM")
            hour = int(parts[0])
            minute = int(parts[1])
            if not (0 <= hour <= 23 and 0 <= minute <= 59):
                raise ValueError("read_time must be valid HH:MM")
        except ValueError:
            raise ValueError("read_time must be HH:MM")
        return v

    @field_validator("interests")
    @classmethod
    def validate_interests(cls, v):
        for interest in v:
            if interest not in VALID_USER_INTERESTS:
                raise ValueError(f"Invalid interest: {interest}")
        return v


class UserResponse(BaseModel):
    id: str
    language: str
    profile: Optional[str]
    read_time: str
    created_at: str
    interests: List[str] = Field(default_factory=list)


class UserUpdate(BaseModel):
    language: Optional[Literal["en", "kn"]] = None
    profile: Optional[Literal["rider", "student", "rural"]] = None
    read_time: Optional[str] = None
    interests: Optional[List[str]] = None

    @field_validator("interests")
    @classmethod
    def validate_interests(cls, v):
        if v is None:
            return v
        seen = []
        for interest in v:
            if interest not in VALID_USER_INTERESTS:
                raise ValueError(f"Invalid interest: {interest}")
            if interest not in seen:
                seen.append(interest)
        return seen


# --- Push Subscription ---

class PushSubscription(BaseModel):
    endpoint: str
    keys: dict


# --- Recaps ---

class CardInRecap(BaseModel):
    id: str
    interest: str = "general"
    region: str = "central"
    stage: str
    headline: str
    summary: str
    affects_you: str
    reason: Optional[str]
    sources: List[dict]
    news_categories: List[str] = Field(default_factory=list)


class RecapToday(BaseModel):
    id: str
    date: str
    cards: List[CardInRecap]


class ImportantNews(BaseModel):
    cards: List[CardInRecap]
    by_category: dict = Field(default_factory=dict)


class RecapSummary(BaseModel):
    id: str
    date: str
    card_count: int
    opened_at: Optional[str] = None
    completed_at: Optional[str] = None


# --- Card Events ---

class CardEvent(BaseModel):
    event: Literal["opened", "completed"]


# --- Cards ---

class CardDetail(BaseModel):
    id: str
    interest: str
    region: str
    stage: str
    affects: str
    effective_date: Optional[date]
    status: str
    headline: str
    summary: str
    action: Optional[str]
    language: str
    sources: List[dict]
    history: List[dict]
    reason: Optional[str] = None


# --- Report ---

class CardReport(BaseModel):
    reason: str


# --- Admin ---

class AdminCardAction(BaseModel):
    action: Literal["approve", "reject", "edit"]
    new_stage: Optional[
        Literal["reported", "announced", "proposed", "passed", "notified", "in_force", "changed", "withdrawn"]
    ] = None
    headline: Optional[str] = None
    summary: Optional[str] = None


# --- Forward Check (Phase 2) ---

class ForwardCheckRequest(BaseModel):
    message: str


class ForwardCheckResponse(BaseModel):
    verdict: Literal["in_force", "proposed", "fake", "can't_verify"]
    confidence: float
    reason: str
    sources: List[dict]


# --- Errors ---

class ErrorResponse(BaseModel):
    error: dict


# --- Token ---

class TokenResponse(BaseModel):
    token: str
    user_id: str
