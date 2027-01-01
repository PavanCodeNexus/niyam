"""Tests for notification timing, card selection and Web Push payloads.

Run from the repo root:
    python -m unittest discover -s workers/tests -p "test_*.py" -v
"""

import json
import os
import sys
import unittest
from datetime import time
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

REPO_ROOT = Path(__file__).resolve().parents[2]
WORKERS_DIR = Path(__file__).resolve().parents[1]
for path in (str(REPO_ROOT), str(WORKERS_DIR)):
    if path not in sys.path:
        sys.path.insert(0, path)

import notifier  # noqa: E402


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
        self.mode = "select"
        self.payload = None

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

    def insert(self, payload):
        self.mode = "insert"
        self.payload = payload
        return self

    def update(self, payload):
        self.mode = "update"
        self.payload = payload
        return self

    def execute(self):
        rows = self.db.tables.setdefault(self.table_name, [])
        if self.mode == "insert":
            new_row = dict(self.payload)
            rows.append(new_row)
            return SimpleNamespace(data=[dict(new_row)])

        matched = [r for r in rows if _matches(r, self.filters)]
        if self.mode == "update":
            for row in matched:
                row.update(self.payload)
            return SimpleNamespace(data=[dict(r) for r in matched])

        result = [dict(r) for r in matched]
        if self.order_col:
            result.sort(key=lambda r: r.get(self.order_col), reverse=self.order_desc)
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


class IsDueTests(unittest.TestCase):
    def test_exact_time_is_due(self):
        self.assertTrue(notifier.is_due(time(8, 0), time(8, 0)))

    def test_window_edges(self):
        self.assertTrue(notifier.is_due(time(8, 0), time(8, 5)))
        self.assertFalse(notifier.is_due(time(8, 0), time(8, 5, 1)))
        self.assertTrue(notifier.is_due(time(8, 0), time(7, 55)))
        self.assertFalse(notifier.is_due(time(8, 0), time(7, 54, 59)))

    def test_midnight_wrap(self):
        self.assertTrue(notifier.is_due(time(23, 58), time(0, 2)))
        self.assertTrue(notifier.is_due(time(0, 1), time(23, 58)))
        self.assertFalse(notifier.is_due(time(23, 50), time(0, 2)))

    def test_missing_time_is_not_due(self):
        self.assertFalse(notifier.is_due(None, time(8, 0)))


class DueUsersTests(unittest.TestCase):
    def test_only_due_users_without_todays_recap(self):
        db = FakeDb(
            {
                "users": [
                    {"id": "u1", "read_time": "08:00:00"},
                    {"id": "u2", "read_time": "12:00:00"},
                    {"id": "u3", "read_time": "08:02:00"},
                    {"id": "u4", "read_time": "08:00"},
                ],
                "recaps": [{"user_id": "u3", "date": "2027-01-01"}],
            }
        )
        with mock.patch.dict(os.environ, {"NOTIFIER_FORCE_USER_ID": ""}, clear=False):
            due = notifier.get_users_due_for_notification(db, time(8, 1), "2027-01-01")
        self.assertEqual(sorted(u["id"] for u in due), ["u1", "u4"])

    def test_force_user_ignores_window_but_not_existing_recap(self):
        db = FakeDb(
            {
                "users": [
                    {"id": "u1", "read_time": "12:00:00"},
                    {"id": "u2", "read_time": "12:00:00"},
                ],
                "recaps": [{"user_id": "u2", "date": "2027-01-01"}],
            }
        )
        with mock.patch.dict(os.environ, {"NOTIFIER_FORCE_USER_ID": "u1"}, clear=False):
            due = notifier.get_users_due_for_notification(db, time(8, 1), "2027-01-01")
        self.assertEqual([u["id"] for u in due], ["u1"])

        with mock.patch.dict(os.environ, {"NOTIFIER_FORCE_USER_ID": "u2"}, clear=False):
            due = notifier.get_users_due_for_notification(db, time(8, 1), "2027-01-01")
        self.assertEqual(due, [])


class CardSelectionTests(unittest.TestCase):
    def _db(self):
        return FakeDb(
            {
                "recaps": [{"user_id": "u1", "card_ids": ["seen_rules"]}],
                "interests": [
                    {"user_id": "u1", "name": "politics"},
                    {"user_id": "u1", "name": "tech"},
                ],
                "cards": [
                    {"id": "pending_card", "status": "pending_review", "interest": "rules", "created_at": "2027-01-01T11:00:00"},
                    {"id": "seen_rules", "status": "published", "interest": "rules", "created_at": "2027-01-01T10:00:00"},
                    {"id": "aff_1", "status": "published", "interest": "rules", "created_at": "2027-01-01T09:00:00"},
                    {"id": "aff_2", "status": "published", "interest": "rules", "created_at": "2027-01-01T08:00:00"},
                    {"id": "other_rules_1", "status": "published", "interest": "rules", "created_at": "2027-01-01T07:00:00"},
                    {"id": "other_rules_2", "status": "published", "interest": "rules", "created_at": "2027-01-01T06:00:00"},
                    {"id": "interest_politics", "status": "published", "interest": "politics", "created_at": "2027-01-01T05:00:00"},
                    {"id": "interest_tech", "status": "published", "interest": "tech", "created_at": "2027-01-01T04:00:00"},
                    {"id": "not_selected", "status": "published", "interest": "sports", "created_at": "2027-01-01T03:00:00"},
                ],
                "card_sources": [
                    {"card_id": "pending_card", "item_id": "i_aff"},
                    {"card_id": "seen_rules", "item_id": "i_seen"},
                    {"card_id": "aff_1", "item_id": "i_aff"},
                    {"card_id": "aff_2", "item_id": "i_aff"},
                    {"card_id": "other_rules_1", "item_id": "i_none"},
                    {"card_id": "other_rules_2", "item_id": "i_none"},
                    {"card_id": "interest_politics", "item_id": "i_none"},
                    {"card_id": "interest_tech", "item_id": "i_none"},
                    {"card_id": "not_selected", "item_id": "i_none"},
                ],
                "items": [
                    {"id": "i_seen", "affected_profiles": ["rider"]},
                    {"id": "i_aff", "affected_profiles": ["rider", "student"]},
                    {"id": "i_none", "affected_profiles": []},
                ],
            }
        )

    def test_priority_order_limit_and_unseen(self):
        user = {"id": "u1", "profile": "rider"}
        cards = notifier.select_cards_for_user(self._db(), user)
        self.assertEqual(
            cards,
            ["aff_1", "aff_2", "other_rules_1", "other_rules_2", "interest_politics"],
        )
        self.assertNotIn("seen_rules", cards)
        self.assertNotIn("pending_card", cards)
        self.assertNotIn("not_selected", cards)

    def test_profile_without_match_puts_all_rules_first(self):
        user = {"id": "u1", "profile": "student"}
        db = self._db()
        for item in db.tables["items"]:
            if item["id"] == "i_aff":
                item["affected_profiles"] = ["rider"]
        cards = notifier.select_cards_for_user(db, user)
        self.assertEqual(
            cards,
            ["aff_1", "aff_2", "other_rules_1", "other_rules_2", "interest_politics"],
        )

    def test_no_available_cards_returns_empty(self):
        db = FakeDb({"recaps": [], "interests": [], "cards": [], "card_sources": [], "items": []})
        self.assertEqual(notifier.select_cards_for_user(db, {"id": "u1", "profile": "rider"}), [])

    def test_alerts_are_shown_to_students_first_and_never_to_riders(self):
        db = FakeDb(
            {
                "recaps": [],
                "interests": [{"user_id": "u1", "name": "general"}],
                "cards": [
                    {"id": "general_1", "status": "published", "interest": "general", "created_at": "2027-01-01T12:00:00"},
                    {"id": "alert_1", "status": "published", "interest": "alerts", "created_at": "2027-01-01T11:00:00"},
                    {"id": "rule_1", "status": "published", "interest": "rules", "created_at": "2027-01-01T10:00:00"},
                ],
                "card_sources": [
                    {"card_id": "general_1", "item_id": "i_none"},
                    {"card_id": "alert_1", "item_id": "i_student"},
                    {"card_id": "rule_1", "item_id": "i_none"},
                ],
                "items": [
                    {"id": "i_student", "affected_profiles": ["student"]},
                    {"id": "i_none", "affected_profiles": None},
                ],
            }
        )
        self.assertEqual(
            notifier.select_cards_for_user(db, {"id": "u1", "profile": "student"}),
            ["alert_1", "rule_1", "general_1"],
        )
        self.assertEqual(
            notifier.select_cards_for_user(db, {"id": "u1", "profile": "rider"}),
            ["rule_1", "general_1"],
        )

    def test_out_of_scope_items_are_never_sent(self):
        db = FakeDb(
            {
                "recaps": [],
                "interests": [{"user_id": "u1", "name": "general"}],
                "cards": [
                    {"id": "out_scope_card", "status": "published", "interest": "general", "created_at": "2027-01-01T12:00:00"},
                    {"id": "in_scope_card", "status": "published", "interest": "general", "created_at": "2027-01-01T11:00:00"},
                ],
                "card_sources": [
                    {"card_id": "out_scope_card", "item_id": "i_out"},
                    {"card_id": "in_scope_card", "item_id": "i_in"},
                ],
                "items": [
                    {"id": "i_out", "affected_profiles": None, "in_scope": False},
                    {"id": "i_in", "affected_profiles": None, "in_scope": True},
                ],
            }
        )
        self.assertEqual(
            notifier.select_cards_for_user(db, {"id": "u1", "profile": "student"}),
            ["in_scope_card"],
        )


class PushPayloadTests(unittest.TestCase):
    def test_english_plural_and_singular(self):
        payload = notifier.build_push_payload({"language": "en"}, "r1", 3)
        self.assertEqual(
            payload,
            {
                "title": "Your Niyam recap is ready",
                "body": "3 cards waiting for you",
                "recap_id": "r1",
                "url": "/",
            },
        )
        one = notifier.build_push_payload({"language": "en"}, "r1", 1)
        self.assertEqual(one["body"], "1 card waiting for you")

    def test_kannada(self):
        payload = notifier.build_push_payload({"language": "kn"}, "r2", 2)
        self.assertEqual(payload["title"], "ನಿಮ್ಮ ನಿಯಮ ಸಾರಾಂಶ ಸಿದ್ಧವಾಗಿದೆ")
        self.assertEqual(payload["body"], "2 ಕಾರ್ಡ್‌ಗಳು ನಿಮಗಾಗಿ ಕಾಯುತ್ತಿವೆ")
        one = notifier.build_push_payload({"language": "kn"}, "r2", 1)
        self.assertEqual(one["body"], "1 ಕಾರ್ಡ್ ನಿಮಗಾಗಿ ಕಾಯುತ್ತಿದೆ")

    def test_unknown_language_falls_back_to_english(self):
        payload = notifier.build_push_payload({"language": "hi"}, "r3", 2)
        self.assertEqual(payload["title"], "Your Niyam recap is ready")
        payload = notifier.build_push_payload({}, "r3", 2)
        self.assertEqual(payload["body"], "2 cards waiting for you")


class SendPushTests(unittest.TestCase):
    def setUp(self):
        self.user = {
            "id": "u1",
            "language": "en",
            "push_subscription": {
                "endpoint": "https://push.example/sub",
                "keys": {"p256dh": "k", "auth": "a"},
            },
        }

    def _sent(self, side_effect=None, supabase=None, language="en"):
        user = {**self.user, "language": language}
        with mock.patch.dict(os.environ, {"NOTIFIER_DRY_RUN": ""}, clear=False), \
                mock.patch.object(notifier, "VAPID_PRIVATE_KEY", "test-private-key"), \
                mock.patch.object(notifier, "VAPID_EMAIL", "admin@niyam.in"), \
                mock.patch.object(notifier, "webpush", side_effect=side_effect) as webpush_mock:
            result = notifier.send_push_notification(user, "recap-1", 2, supabase=supabase)
        return result, webpush_mock

    def test_sends_english_payload(self):
        sent, webpush_mock = self._sent()
        self.assertTrue(sent)
        webpush_mock.assert_called_once()
        kwargs = webpush_mock.call_args.kwargs
        self.assertEqual(kwargs["subscription_info"], self.user["push_subscription"])
        self.assertEqual(kwargs["vapid_private_key"], "test-private-key")
        self.assertEqual(kwargs["vapid_claims"], {"sub": "mailto:admin@niyam.in"})
        self.assertEqual(kwargs["ttl"], 3600)
        self.assertEqual(
            json.loads(kwargs["data"]),
            {
                "title": "Your Niyam recap is ready",
                "body": "2 cards waiting for you",
                "recap_id": "recap-1",
                "url": "/",
            },
        )

    def test_sends_kannada_payload(self):
        sent, webpush_mock = self._sent(language="kn")
        self.assertTrue(sent)
        payload = json.loads(webpush_mock.call_args.kwargs["data"])
        self.assertEqual(payload["title"], "ನಿಮ್ಮ ನಿಯಮ ಸಾರಾಂಶ ಸಿದ್ಧವಾಗಿದೆ")
        self.assertEqual(payload["body"], "2 ಕಾರ್ಡ್‌ಗಳು ನಿಮಗಾಗಿ ಕಾಯುತ್ತಿವೆ")

    def test_dry_run_skips_send(self):
        with mock.patch.dict(os.environ, {"NOTIFIER_DRY_RUN": "1"}, clear=False), \
                mock.patch.object(notifier, "VAPID_PRIVATE_KEY", "test-private-key"), \
                mock.patch.object(notifier, "webpush") as webpush_mock:
            result = notifier.send_push_notification(self.user, "recap-1", 2)
        self.assertFalse(result)
        webpush_mock.assert_not_called()

    def test_no_subscription_skips_send(self):
        user = {**self.user, "push_subscription": None}
        with mock.patch.dict(os.environ, {"NOTIFIER_DRY_RUN": ""}, clear=False), \
                mock.patch.object(notifier, "VAPID_PRIVATE_KEY", "test-private-key"), \
                mock.patch.object(notifier, "webpush") as webpush_mock:
            result = notifier.send_push_notification(user, "recap-1", 2)
        self.assertFalse(result)
        webpush_mock.assert_not_called()

    def test_missing_vapid_key_skips_send(self):
        with mock.patch.dict(os.environ, {"NOTIFIER_DRY_RUN": ""}, clear=False), \
                mock.patch.object(notifier, "VAPID_PRIVATE_KEY", ""), \
                mock.patch.object(notifier, "webpush") as webpush_mock:
            result = notifier.send_push_notification(self.user, "recap-1", 2)
        self.assertFalse(result)
        webpush_mock.assert_not_called()

    def test_gone_subscription_is_cleared(self):
        for status in (404, 410):
            with self.subTest(status=status):
                db = FakeDb({"users": [{"id": "u1", "push_subscription": {"endpoint": "x"}}]})
                error = notifier.WebPushException(
                    "gone", response=SimpleNamespace(status_code=status)
                )
                sent, _ = self._sent(side_effect=error, supabase=db)
                self.assertFalse(sent)
                self.assertIsNone(db.tables["users"][0]["push_subscription"])

    def test_server_error_keeps_subscription(self):
        db = FakeDb({"users": [{"id": "u1", "push_subscription": {"endpoint": "x"}}]})
        error = notifier.WebPushException(
            "server error", response=SimpleNamespace(status_code=500)
        )
        sent, _ = self._sent(side_effect=error, supabase=db)
        self.assertFalse(sent)
        self.assertEqual(db.tables["users"][0]["push_subscription"], {"endpoint": "x"})

    def test_gone_subscription_without_supabase_does_not_crash(self):
        error = notifier.WebPushException("gone", response=SimpleNamespace(status_code=410))
        sent, _ = self._sent(side_effect=error)
        self.assertFalse(sent)

    def test_unexpected_error_returns_false(self):
        sent, _ = self._sent(side_effect=RuntimeError("boom"))
        self.assertFalse(sent)


if __name__ == "__main__":
    unittest.main()
