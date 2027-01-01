"""Resolve publication names for source links on cards and recaps."""

from typing import Dict, Iterable


def resolve_source_names(supabase, items: Iterable[dict]) -> Dict[str, str]:
    """Return {source_id: source name} for the source_ids referenced by items."""
    source_ids = sorted({
        item.get("source_id")
        for item in items
        if isinstance(item, dict) and item.get("source_id")
    })
    if not source_ids:
        return {}

    rows = (
        supabase.table("sources").select("id, name")
        .in_("id", source_ids).execute().data or []
    )
    return {
        row["id"]: row["name"]
        for row in rows
        if row.get("id") and row.get("name")
    }
