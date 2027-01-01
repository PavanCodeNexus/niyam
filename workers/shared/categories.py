"""
Shared news-category taxonomy for Home's Important news tabs.

Categories are a multi-value browse taxonomy, separate from `interest`
(which drives recap selection and the rules/alerts pipeline). A card can
belong to several categories, for example a Bengaluru Karnataka politics
story is both "politics", "karnataka" and "bengaluru".
"""

import re
from typing import Iterable, List, Optional

VALID_NEWS_CATEGORIES = [
    "politics",
    "entertainment",
    "sports",
    "tech",
    "world",
    "karnataka",
    "bengaluru",
    "ai",
]
VALID_NEWS_CATEGORY_SET = set(VALID_NEWS_CATEGORIES)

# `interest` values that are also browse categories.
TOPIC_INTEREST_CATEGORIES = {"politics", "entertainment", "sports", "tech"}

_KARNATAKA_RE = re.compile(r"(?i)(?:\bkarnataka\b|ಕರ್ನಾಟಕ)")
_BENGALURU_RE = re.compile(r"(?i)(?:\bbengaluru\b|\bbangalore\b|ಬೆಂಗಳೂರು)")
_AI_RE = re.compile(
    r"(?i)(?:"
    r"\bai\b|\ba\.i\.|\bartificial intelligence\b|\bmachine learning\b|"
    r"\bgenai\b|\bgenerative ai\b|\bdeepfakes?\b|\bchatbots?\b|"
    r"\bllms?\b|\blarge language models?\b|\bagentic ai\b|ಎಐ"
    r")"
)


def normalize_news_categories(
    categories,
    *,
    interest: Optional[str] = None,
    region: Optional[str] = None,
    title: str = "",
    excerpt: str = "",
    extra_text: str = "",
) -> List[str]:
    """Return clean, deduplicated, ordered news categories.

    Keeps valid model/DB tags and adds deterministic ones:
    - topic interest (politics/entertainment/sports/tech) -> category;
    - Karnataka region or Karnataka text -> "karnataka";
    - Bengaluru/Bangalore text -> "bengaluru" (and "karnataka");
    - AI terms -> "ai".
    "world" is model-assigned (prompt) and never guessed from text here so a
    national story that merely mentions another country is not mislabelled.
    """
    if isinstance(categories, str):
        candidates = [categories]
    elif isinstance(categories, (list, tuple, set)):
        candidates = list(categories)
    else:
        candidates = []

    cleaned = []
    for raw in candidates:
        if not isinstance(raw, str):
            continue
        value = raw.strip().lower()
        if value in VALID_NEWS_CATEGORY_SET and value not in cleaned:
            cleaned.append(value)

    interest_value = (interest or "").strip().lower()
    if interest_value in TOPIC_INTEREST_CATEGORIES and interest_value not in cleaned:
        cleaned.append(interest_value)

    text = "\n".join(part for part in (title, excerpt, extra_text) if part)

    if (region or "").strip().lower() == "karnataka" and "karnataka" not in cleaned:
        cleaned.append("karnataka")
    if text and _KARNATAKA_RE.search(text) and "karnataka" not in cleaned:
        cleaned.append("karnataka")

    if text and _BENGALURU_RE.search(text):
        if "bengaluru" not in cleaned:
            cleaned.append("bengaluru")
        if "karnataka" not in cleaned:
            cleaned.append("karnataka")

    if text and _AI_RE.search(text) and "ai" not in cleaned:
        cleaned.append("ai")

    return [category for category in VALID_NEWS_CATEGORIES if category in cleaned]
