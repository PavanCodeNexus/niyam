"""Tests for recap source-name resolution and affects_you data."""

import sys
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1 + 1]
BACKEND_DIR = REPO_ROOT / "backend"
for path in (str(REPO_ROOT), str(BACKEND_DIR)):
    if path not in sys.path:
        sys.path.insert(0, path)

from routes.recaps import _recap_payload  # noqa: E402
from services.source_names import resolve_source_names  # noqa: E402


class FakeResult:
    def __init__(self, data):
        self.data = data


class FakeQuery:
    def __init__(self, table):
        self.table_name = table
        self.select_args = None
        self.filters = []

    def select(self, *args):
        self.select_args = args
        return self

    def in_(self, col, values):
        self.filters.append(("in", col, list(values)))
        return self

    def eq(self, col, value):
        self.filters.append(("eq", col, value))
        return self

    def execute(self):
        raise AssertionError("query must be run through FakeSupabase")


class FakeSupabase:
    def __init__(self, tables):
        self.tables = tables
        self.queries = []

    def table(self, name):
        query = FakeQuery(name)
        tables = self.tables
        original_execute = query.execute

        def execute():
            rows = list(tables.get(name, []))
            for op, col, value in query.filters:
                if op == "eq":
                    rows = [r for r in rows if r.get(col) == value]
                elif op == "in":
                    rows = [r for r in rows if r.get(col) in value]
            return FakeResult(rows)

        query.execute = execute
        self.queries.append(query)
        return query


class RecapSourceTests(unittest.TestCase):
    def setUp(self):
        self.card = {
            "id": "c1",
            "interest": "politics",
            "region": "central",
            "stage": "reported",
            "affects": "maybe",
            "status": "published",
            "card_text": [
                {"language": "en", "headline": "KVIC reports Khadi sales", "summary": "Summary"}
            ],
            "card_sources": [
                {
                    "item_id": "i1",
                    "items": {
                        "id": "i1",
                        "url": "https://example.com/kvic",
                        "title": "Long scraped item title, not the source name",
                        "source_id": "s1",
                        "affects_you_reason": "Supports rural artisans",
                        "affected_profiles": ["rural"],
                    },
                }
            ],
        }
        self.supabase = FakeSupabase({
            "cards": [self.card],
            "sources": [{"id": "s1", "name": "PIB Bengaluru (Karnataka)"}],
        })
        self.recap = {
            "id": "r1",
            "date": "2027-01-01",
            "card_ids": ["c1"],
            "users": {"language": "en", "profile": "rural"},
        }

    def test_resolve_source_names_maps_ids_to_publication_names(self):
        names = resolve_source_names(
            self.supabase,
            [{"source_id": "s1"}, {"source_id": "s1"}, {"source_id": None}],
        )
        self.assertEqual(names, {"s1": "PIB Bengaluru (Karnataka)"})

    def test_recap_source_name_is_publication_not_item_title(self):
        payload = _recap_payload(self.supabase, self.recap)
        source = payload["cards"][0].sources[0]
        self.assertEqual(source["name"], "PIB Bengaluru (Karnataka)")
        self.assertNotEqual(source["name"], self.card["card_sources"][0]["items"]["title"])

    def test_recap_affects_you_uses_profile_against_item_profiles(self):
        payload = _recap_payload(self.supabase, self.recap)
        self.assertEqual(payload["cards"][0].affects_you, "yes")
        self.assertEqual(payload["cards"][0].reason, "Supports rural artisans")

        self.recap["users"]["profile"] = "student"
        payload = _recap_payload(self.supabase, self.recap)
        self.assertEqual(payload["cards"][0].affects_you, "no")


if __name__ == "__main__":
    unittest.main()
