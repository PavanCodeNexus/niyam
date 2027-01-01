"""Tests for GET /api/v1/cards/important (extra published cards on Home)."""

import asyncio
import sys
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

REPO_ROOT = Path(__file__).resolve().parents[2]
BACKEND_DIR = REPO_ROOT / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from models.schemas import ImportantNews  # noqa: E402
from routes import cards as cards_route  # noqa: E402


def _matches(row, filters):
    for op, col, value in filters:
        if op == "eq" and row.get(col) != value:
            return False
        if op == "in" and row.get(col) not in value:
            return False
    return True


class FakeQuery:
    def __init__(self, db, table):
        self.db = db
        self.table_name = table
        self.filters = []
        self.order_col = None
        self.order_desc = False
        self.limit_n = None

    def select(self, *args, **kwargs):
        return self

    def eq(self, col, value):
        self.filters.append(("eq", col, value))
        return self

    def in_(self, col, values):
        self.filters.append(("in", col, list(values)))
        return self

    def order(self, col, desc=False):
        self.order_col = col
        self.order_desc = desc
        return self

    def limit(self, n):
        self.limit_n = n
        return self

    def execute(self):
        rows = self.db.tables.setdefault(self.table_name, [])
        result = [dict(row) for row in rows if _matches(row, self.filters)]
        if self.order_col:
            result.sort(key=lambda row: row.get(self.order_col), reverse=self.order_desc)
        if self.limit_n is not None:
            result = result[: self.limit_n]
        return SimpleNamespace(data=result)


class FakeDb:
    def __init__(self, tables=None):
        self.tables = {
            name: [dict(row) for row in rows] for name, rows in (tables or {}).items()
        }

    def table(self, name):
        return FakeQuery(self, name)


def _item(item_id, *, in_scope=True, profiles=None, reason=None, source_id="s1"):
    return {
        "id": item_id,
        "url": f"https://example.com/{item_id}",
        "source_id": source_id,
        "affects_you_reason": reason,
        "affected_profiles": profiles,
        "in_scope": in_scope,
    }


def _card(
    card_id,
    interest,
    created_at,
    *,
    status="published",
    stage="reported",
    headline=None,
    items=None,
    text_language="en",
    news_categories=None,
):
    headline = headline or f"Headline {card_id}"
    return {
        "id": card_id,
        "interest": interest,
        "region": "central",
        "stage": stage,
        "affects": "maybe",
        "status": status,
        "created_at": created_at,
        "news_categories": news_categories or [],
        "card_text": [
            {"language": text_language, "headline": headline, "summary": f"Summary {card_id}"},
        ],
        "card_sources": [
            {"item_id": item["id"], "items": item} for item in (items or [])
        ],
    }


class ImportantCardsTests(unittest.TestCase):
    def _db(self):
        return FakeDb(
            {
                "users": [
                    {"id": "u1", "language": "en", "profile": "rider"},
                    {"id": "student", "language": "en", "profile": "student"},
                ],
                "interests": [
                    {"user_id": "u1", "name": "tech"},
                    {"user_id": "student", "name": "general"},
                ],
                "sources": [{"id": "s1", "name": "PIB"}],
                "recaps": [
                    {
                        "user_id": "u1",
                        "date": "2027-01-01",
                        "card_ids": ["today_tech"],
                    }
                ],
                "cards": [
                    _card(
                        "today_tech",
                        "tech",
                        "2027-01-01T12:00:00",
                        items=[_item("i_in")],
                    ),
                    _card(
                        "out_scope",
                        "tech",
                        "2027-01-01T11:00:00",
                        items=[_item("i_out", in_scope=False)],
                    ),
                    _card(
                        "new_tech",
                        "tech",
                        "2027-01-01T10:00:00",
                        items=[_item("i_in", profiles=["rider"], reason="You use this tech")],
                    ),
                    _card(
                        "rule_card",
                        "rules",
                        "2027-01-01T09:00:00",
                        stage="passed",
                        items=[_item("i_in")],
                    ),
                    _card(
                        "politics_card",
                        "politics",
                        "2027-01-01T08:00:00",
                        items=[_item("i_in")],
                    ),
                    _card(
                        "pending_tech",
                        "tech",
                        "2027-01-01T07:00:00",
                        status="pending_review",
                        items=[_item("i_in")],
                    ),
                    _card(
                        "alert_card",
                        "alerts",
                        "2027-01-01T06:00:00",
                        items=[_item("i_in", profiles=["student"])],
                    ),
                    _card(
                        "general_card",
                        "general",
                        "2027-01-01T05:00:00",
                        items=[_item("i_in")],
                    ),
                ],
            }
        )

    def test_matching_interest_and_rules_newest_first_excluding_today(self):
        result = cards_route.important_cards_for_user(
            self._db(), "u1", today="2027-01-01"
        )
        ImportantNews.model_validate(result)
        cards = result["cards"]
        self.assertEqual([card["id"] for card in cards], ["new_tech", "rule_card"])
        self.assertEqual(cards[0]["headline"], "Headline new_tech")
        self.assertEqual(cards[0]["affects_you"], "yes")
        self.assertEqual(cards[0]["reason"], "You use this tech")
        self.assertEqual(cards[0]["sources"], [{"name": "PIB", "url": "https://example.com/i_in"}])
        self.assertEqual(cards[1]["stage"], "passed")
        self.assertEqual(cards[1]["affects_you"], "maybe")

    def test_student_gets_alerts_and_rider_does_not(self):
        db = self._db()
        student = cards_route.important_cards_for_user(db, "student", today="2027-01-01")
        self.assertEqual(
            [card["id"] for card in student["cards"]],
            ["rule_card", "alert_card", "general_card"],
        )
        rider = cards_route.important_cards_for_user(db, "u1", today="2027-01-01")
        self.assertNotIn("alert_card", [card["id"] for card in rider["cards"]])
        self.assertNotIn("general_card", [card["id"] for card in rider["cards"]])

    def test_limit_is_newest_five(self):
        db = FakeDb(
            {
                "users": [{"id": "u1", "language": "en", "profile": "rider"}],
                "interests": [],
                "sources": [{"id": "s1", "name": "PIB"}],
                "recaps": [],
                "cards": [
                    _card(f"rule_{i}", "rules", f"2027-01-0{i}T10:00:00", items=[_item("i_in")])
                    for i in range(1, 8)
                ],
            }
        )
        result = cards_route.important_cards_for_user(db, "u1", today="2027-01-01")
        self.assertEqual(
            [card["id"] for card in result["cards"]],
            ["rule_7", "rule_6", "rule_5", "rule_4", "rule_3"],
        )

    def test_no_eligible_cards_returns_empty_list(self):
        db = FakeDb(
            {
                "users": [{"id": "u1", "language": "en", "profile": "rider"}],
                "interests": [{"user_id": "u1", "name": "sports"}],
                "sources": [],
                "recaps": [],
                "cards": [
                    _card("politics", "politics", "2027-01-01T10:00:00", items=[_item("i_in")])
                ],
            }
        )
        self.assertEqual(
            cards_route.important_cards_for_user(db, "u1", today="2027-01-01"),
            {"cards": []},
        )

    def test_endpoint_returns_important_news(self):
        db = self._db()
        with mock.patch.object(cards_route, "get_supabase_admin", return_value=db):
            result = asyncio.run(cards_route.get_important_cards(user_id="u1"))
        ImportantNews.model_validate(result)
        self.assertIn("new_tech", [card["id"] for card in result["cards"]])
        self.assertIn("by_category", result)

    def test_category_tabs_exclude_todays_recap_and_alerts(self):
        db = self._db()
        result = cards_route.important_categories_for_user(db, "u1", today="2027-01-01")
        by_category = result["by_category"]
        ids = {cid for cards in by_category.values() for cid in [c["id"] for c in cards]}
        # today_tech is in today's recap and out of category feed; alert_card is an alert.
        self.assertNotIn("today_tech", ids)
        self.assertNotIn("alert_card", ids)

    def test_category_card_appears_under_multiple_categories(self):
        db = FakeDb(
            {
                "users": [{"id": "u1", "language": "en", "profile": "rider"}],
                "interests": [],
                "sources": [{"id": "s1", "name": "PIB"}],
                "recaps": [],
                "cards": [
                    _card(
                        "multi",
                        "tech",
                        "2027-01-01T10:00:00",
                        items=[_item("i_in")],
                        news_categories=["tech", "karnataka", "ai"],
                    ),
                ],
            }
        )
        result = cards_route.important_categories_for_user(db, "u1", today="2027-01-01")
        self.assertEqual(
            [c["id"] for c in result["by_category"]["tech"]], ["multi"]
        )
        self.assertEqual(
            [c["id"] for c in result["by_category"]["karnataka"]], ["multi"]
        )
        self.assertEqual(
            [c["id"] for c in result["by_category"]["ai"]], ["multi"]
        )
        self.assertEqual(result["by_category"]["world"], [])

    def test_category_limit_is_five_per_category(self):
        db = FakeDb(
            {
                "users": [{"id": "u1", "language": "en", "profile": "rider"}],
                "interests": [],
                "sources": [{"id": "s1", "name": "PIB"}],
                "recaps": [],
                "cards": [
                    _card(
                        f"c{i}", "tech", f"2027-01-01T10:{i:02d}:00",
                        items=[_item(f"i{i}")], news_categories=["tech"],
                    )
                    for i in range(8)
                ],
            }
        )
        result = cards_route.important_categories_for_user(db, "u1", today="2027-01-01")
        tech_ids = [c["id"] for c in result["by_category"]["tech"]]
        self.assertEqual(len(tech_ids), 5)
        self.assertEqual(tech_ids, ["c7", "c6", "c5", "c4", "c3"])

    def test_out_of_scope_and_pending_excluded_from_categories(self):
        db = FakeDb(
            {
                "users": [{"id": "u1", "language": "en", "profile": "rider"}],
                "interests": [],
                "sources": [{"id": "s1", "name": "PIB"}],
                "recaps": [],
                "cards": [
                    _card(
                        "out_scope_cat", "tech", "2027-01-01T10:00:00",
                        items=[_item("i_out", in_scope=False)], news_categories=["tech"],
                    ),
                    _card(
                        "pending_cat", "tech", "2027-01-01T09:00:00",
                        status="pending_review", items=[_item("i_in")], news_categories=["tech"],
                    ),
                    _card(
                        "in_scope_cat", "tech", "2027-01-01T08:00:00",
                        items=[_item("i_in")], news_categories=["tech"],
                    ),
                ],
            }
        )
        result = cards_route.important_categories_for_user(db, "u1", today="2027-01-01")
        tech_ids = [c["id"] for c in result["by_category"]["tech"]]
        self.assertEqual(tech_ids, ["in_scope_cat"])

    def test_category_hydrates_language_and_sources(self):
        db = FakeDb(
            {
                "users": [{"id": "u1", "language": "kn", "profile": "rider"}],
                "interests": [],
                "sources": [{"id": "s1", "name": "PIB Bengaluru"}],
                "recaps": [],
                "cards": [
                    _card(
                        "kn_card", "tech", "2027-01-01T10:00:00",
                        items=[_item("i_in", profiles=["rider"], reason="You ride")],
                        news_categories=["tech"],
                    ),
                ],
            }
        )
        result = cards_route.important_categories_for_user(db, "u1", today="2027-01-01")
        card = result["by_category"]["tech"][0]
        self.assertEqual(card["headline"], "Headline kn_card")
        self.assertEqual(card["sources"], [{"name": "PIB Bengaluru", "url": "https://example.com/i_in"}])
        self.assertEqual(card["news_categories"], ["tech"])


if __name__ == "__main__":
    unittest.main()
