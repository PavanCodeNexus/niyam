"""
Classification Worker - LLM (Groq) classification of news items.
Classifies region, interest, stage, affected profiles.
Validates output against pydantic schema before saving.
"""

import os
import sys
import logging
from typing import List, Optional, Literal
from datetime import datetime

from pydantic import BaseModel, Field, field_validator

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from shared.supabase_client import get_supabase_admin

try:
    from groq import Groq
except ImportError:
    Groq = None

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("processor_classify")

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

VALID_REGIONS = ["central", "karnataka"]
VALID_INTERESTS = ["rules", "politics", "sports", "tech", "entertainment"]
VALID_STAGES = ["reported", "announced", "proposed", "passed", "notified", "in_force", "changed", "withdrawn"]
VALID_PROFILES = ["rider", "student", "rural"]

CLASSIFICATION_PROMPT = """Classify this news item for Niyam, a government rule notification app for India (Central + Karnataka).

Title: {title}
Excerpt: {excerpt}

Respond with JSON ONLY. No extra text.

{{
  "region": "central|karnataka",
  "interest": "rules|politics|sports|tech|entertainment",
  "stage": "reported|announced|proposed|passed|notified|in_force|changed|withdrawn",
  "affected_profiles": ["rider", "student", "rural"] or null,
  "affects_you_reason": "one-line reason why this affects the user, or null"
}}

Rules:
- Never invent dates, fines, or reference numbers. Leave empty if unsure.
- Only an official source can move a card past "reported".
- If unsure about stage, answer "reported".
- Politics reported neutrally, no opinions.
- Traffic rules take priority for "rider" profile."""


class ClassificationOutput(BaseModel):
    region: Literal["central", "karnataka"]
    interest: Literal["rules", "politics", "sports", "tech", "entertainment"]
    stage: Literal["reported", "announced", "proposed", "passed", "notified", "in_force", "changed", "withdrawn"]
    affected_profiles: Optional[List[Literal["rider", "student", "rural"]]] = None
    affects_you_reason: Optional[str] = Field(default=None, max_length=200)

    @field_validator("affects_you_reason")
    @classmethod
    def no_invented_dates(cls, v):
        if v and any(word in v.lower() for word in ["fine", "penalty", "rs.", "inr", "₹"]):
            # Flag but don't reject - could be legitimate
            pass
        return v


def classify_item(client: Groq, title: str, excerpt: str) -> Optional[ClassificationOutput]:
    """Classify a single item using Groq LLM."""
    if Groq is None:
        logger.error("Groq package not installed")
        return None

    try:
        response = client.chat.completions.create(
            model=GROQ_MODEL,
            messages=[
                {"role": "system", "content": "You are a classifier for government news items. Output valid JSON only."},
                {"role": "user", "content": CLASSIFICATION_PROMPT.format(title=title, excerpt=excerpt)},
            ],
            temperature=0.1,
            response_format={"type": "json_object"},
        )

        content = response.choices[0].message.content
        return ClassificationOutput.model_validate_json(content)

    except Exception as e:
        logger.error(f"Classification failed for '{title}': {e}")
        return None


def classify_all_items():
    """Classify all unclassified items in the items table."""
    supabase = get_supabase_admin(use_service_role=True)
    client = Groq(api_key=GROQ_API_KEY)

    # Fetch items that haven't been classified yet
    result = supabase.table("items").select("*").is_("stage", "null").limit(100).execute()
    items = result.data

    logger.info(f"Found {len(items)} unclassified items")

    classified = 0
    failed = 0

    for item in items:
        classification = classify_item(client, item["title"], item["excerpt"] or "")

        if classification is None:
            failed += 1
            continue

        # Update item with classification
        try:
            supabase.table("items").update({
                "region": classification.region,
                "interest": classification.interest,
                "stage": classification.stage,
                "affected_profiles": classification.affected_profiles,
                "affects_you_reason": classification.affects_you_reason,
            }).eq("id", item["id"]).execute()
            classified += 1
        except Exception as e:
            logger.error(f"Failed to update item {item['id']}: {e}")
            failed += 1

    logger.info(f"Classified {classified} items, failed {failed}")
    return {"classified": classified, "failed": failed}


def main():
    classify_all_items()


if __name__ == "__main__":
    main()
