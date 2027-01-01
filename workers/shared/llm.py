"""Shared LLM client helper for workers.

Uses Gemini when GEMINI_API_KEY is configured (default), otherwise Groq.
Override with CLASSIFIER_PROVIDER=gemini|groq.
"""

import logging
import os
import time
from pathlib import Path
from typing import List, Optional, Tuple

from dotenv import load_dotenv

# Load workers/.env relative to this file (same as supabase_client).
load_dotenv(Path(__file__).resolve().parent.parent / ".env")

try:
    from groq import Groq
except ImportError:
    Groq = None

try:
    from google import genai
    from google.genai import types as genai_types
except ImportError:
    genai = None
    genai_types = None

logger = logging.getLogger("llm")

GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-20b")


def get_provider(provider: Optional[str] = None) -> str:
    """Return the selected provider name: 'gemini' or 'groq'."""
    name = (provider or os.getenv("CLASSIFIER_PROVIDER", "")).strip().lower()
    if name:
        return name
    return "gemini" if os.getenv("GEMINI_API_KEY", "").strip() else "groq"


def detect_provider(client) -> str:
    """Detect the provider from an already-created client."""
    if genai is not None and isinstance(client, genai.Client):
        return "gemini"
    return "groq"


def create_client(provider: Optional[str] = None) -> Tuple[str, object]:
    """Create an LLM client and return (provider_name, client)."""
    name = get_provider(provider)
    if name == "gemini":
        if genai is None:
            raise RuntimeError("google-genai package not installed")
        key = os.getenv("GEMINI_API_KEY", "").strip()
        if not key:
            raise RuntimeError("GEMINI_API_KEY not configured")
        return name, genai.Client(api_key=key)
    if name == "groq":
        if Groq is None:
            raise RuntimeError("Groq package not installed")
        key = os.getenv("GROQ_API_KEY", "").strip()
        if not key:
            raise RuntimeError("GROQ_API_KEY not configured")
        return name, Groq(api_key=key)
    raise ValueError(f"Unknown LLM provider: {name}")


def _is_rate_limit(exc: Exception) -> bool:
    text = str(exc).lower()
    return any(
        marker in text
        for marker in ("429", "rate limit", "resource_exhausted", "quota", "too many requests")
    )


def complete_json(
    client,
    messages: List[dict],
    temperature: float,
    provider: Optional[str] = None,
    max_retries: int = 4,
) -> str:
    """Call the LLM and return raw JSON text.

    ``messages`` uses the chat shape (``role`` + ``content``); Gemini gets the
    system text as ``system_instruction`` and the user text as ``contents``.
    Retries transient errors and rate limits with backoff.
    """
    name = provider or detect_provider(client)
    system = "\n".join(str(m.get("content", "")) for m in messages if m.get("role") == "system")
    user = "\n\n".join(str(m.get("content", "")) for m in messages if m.get("role") == "user")

    last_error = None
    for attempt in range(max_retries):
        try:
            if name == "gemini":
                if genai_types is None:
                    raise RuntimeError("google-genai package not installed")
                config = genai_types.GenerateContentConfig(
                    system_instruction=system or None,
                    temperature=temperature,
                    response_mime_type="application/json",
                )
                response = client.models.generate_content(
                    model=GEMINI_MODEL,
                    contents=user,
                    config=config,
                )
                text = getattr(response, "text", None) or ""
                if not text.strip():
                    raise RuntimeError("Empty Gemini response")
                return text
            if name == "groq":
                response = client.chat.completions.create(
                    model=GROQ_MODEL,
                    messages=messages,
                    temperature=temperature,
                    response_format={"type": "json_object"},
                )
                content = response.choices[0].message.content
                if not content:
                    raise RuntimeError("Empty Groq response")
                return content
            raise ValueError(f"Unknown LLM provider: {name}")
        except Exception as e:
            last_error = e
            wait = (15 * (attempt + 1)) if _is_rate_limit(e) else 2 ** attempt
            logger.warning(f"{name} call failed (attempt {attempt + 1}/{max_retries}): {e}")
            if attempt < max_retries - 1:
                time.sleep(wait)
    raise last_error
