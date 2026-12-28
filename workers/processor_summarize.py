"""
Summarization Worker - LLM (Groq) summarization of classified items.
Generates English + Kannada summaries for card_text table.
"""

import os
import sys
import logging
from typing import Optional

from pydantic import BaseModel

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from shared.supabase_client import get_supabase_admin

try:
    from groq import Groq
except ImportError:
    Groq = None

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("processor_summarize")

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

ENGLISH_SUMMARY_PROMPT = """Write a concise summary (max 2 sentences) of this government news item for a general audience.

Include: what the rule/change is, who it affects, and any action needed.
Keep it under 200 words. Be factual. Do not invent dates or penalties.

Title: {title}
Excerpt: {excerpt}
Interest: {interest}
Stage: {stage}

Respond with JSON ONLY:
{{
  "headline": "max 60 chars",
  "summary": "max 200 words",
  "action": "one-line action for the user or null"
}}"""

KANNADA_SUMMARY_PROMPT = """Translate this English summary into Kannada for a Kannada-first user.

Keep it simple, clear, and factual. Do not invent dates or penalties.

English headline: {headline}
English summary: {summary}
English action: {action}

Respond with JSON ONLY:
{{
  "headline_kn": "Kannada headline (max 60 chars)",
  "summary_kn": "Kannada summary",
  "action_kn": "Kannada action or null"
}}"""


class EnglishSummaryOutput(BaseModel):
    headline: str
    summary: str
    action: Optional[str] = None


class KannadaSummaryOutput(BaseModel):
    headline_kn: str
    summary_kn: str
    action_kn: Optional[str] = None


def summarize_english(client: Groq, title: str, excerpt: str, interest: str, stage: str) -> Optional[EnglishSummaryOutput]:
    try:
        response = client.chat.completions.create(
            model=GROQ_MODEL,
            messages=[
                {"role": "system", "content": "You are a summarizer for government news. Output valid JSON only."},
                {"role": "user", "content": ENGLISH_SUMMARY_PROMPT.format(
                    title=title, excerpt=excerpt, interest=interest, stage=stage
                )},
            ],
            temperature=0.3,
            response_format={"type": "json_object"},
        )
        content = response.choices[0].message.content
        return EnglishSummaryOutput.model_validate_json(content)
    except Exception as e:
        logger.error(f"English summarization failed for '{title}': {e}")
        return None


def summarize_kannada(client: Groq, headline: str, summary: str, action: Optional[str]) -> Optional[KannadaSummaryOutput]:
    try:
        response = client.chat.completions.create(
            model=GROQ_MODEL,
            messages=[
                {"role": "system", "content": "You are a Kannada translator for government news. Output valid JSON only."},
                {"role": "user", "content": KANNADA_SUMMARY_PROMPT.format(
                    headline=headline, summary=summary, action=action or ""
                )},
            ],
            temperature=0.3,
            response_format={"type": "json_object"},
        )
        content = response.choices[0].message.content
        return KannadaSummaryOutput.model_validate_json(content)
    except Exception as e:
        logger.error(f"Kannada summarization failed: {e}")
        return None


def summarize_all_items():
    """Summarize all classified items that don't have cards yet."""
    supabase = get_supabase_admin(use_service_role=True)
    client = Groq(api_key=GROQ_API_KEY)

    # Fetch classified items that don't have cards yet
    result = supabase.table("items").select("*").not_.is_("stage", "null").limit(100).execute()
    items = result.data

    logger.info(f"Found {len(items)} classified items to summarize")

    created = 0
    failed = 0

    for item in items:
        # Skip if card already exists for this item
        existing_card = supabase.table("card_sources").select("card_id").eq("item_id", item["id"]).execute()
        if existing_card.data:
            continue

        # English summary
        eng = summarize_english(client, item["title"], item["excerpt"] or "", item.get("interest") or "rules", item.get("stage") or "reported")
        if eng is None:
            failed += 1
            continue

        # Kannada summary
        kan = summarize_kannada(client, eng.headline, eng.summary, eng.action)
        if kan is None:
            failed += 1
            continue

        # Determine affects field
        affects = "maybe"
        if item.get("affects_you_reason"):
            if "yes" in item["affects_you_reason"].lower():
                affects = "yes"
            elif "no" in item["affects_you_reason"].lower():
                affects = "no"

        # Create card
        try:
            card_result = supabase.table("cards").insert({
                "interest": item.get("interest") or "rules",
                "region": item.get("region") or "central",
                "stage": item.get("stage") or "reported",
                "affects": affects,
                "effective_date": None,
                "status": "pending_review",
            }).execute()
            card_id = card_result.data[0]["id"]

            # Store English text
            supabase.table("card_text").insert({
                "card_id": card_id,
                "language": "en",
                "headline": eng.headline,
                "summary": eng.summary,
                "action": eng.action,
            }).execute()

            # Store Kannada text
            supabase.table("card_text").insert({
                "card_id": card_id,
                "language": "kn",
                "headline": kan.headline_kn,
                "summary": kan.summary_kn,
                "action": kan.action_kn,
            }).execute()

            # Link card to source item
            supabase.table("card_sources").insert({
                "card_id": card_id,
                "item_id": item["id"],
            }).execute()

            created += 1
        except Exception as e:
            logger.error(f"Failed to create card for item {item['id']}: {e}")
            failed += 1

    logger.info(f"Created {created} cards, failed {failed}")
    return {"created": created, "failed": failed}


def main():
    summarize_all_items()


if __name__ == "__main__":
    main()
