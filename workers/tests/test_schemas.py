"""Tests for API interest validation after adding the general topic."""

import sys
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
BACKEND_DIR = REPO_ROOT / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from models.schemas import UserCreate, UserUpdate  # noqa: E402


class InterestValidationTests(unittest.TestCase):
    def test_user_can_select_general(self):
        user = UserCreate(language="en", interests=["rules", "general"], read_time="08:00")
        self.assertEqual(user.interests, ["rules", "general"])

    def test_alerts_is_not_user_selectable(self):
        with self.assertRaises(ValueError):
            UserCreate(language="en", interests=["alerts"], read_time="08:00")
        with self.assertRaises(ValueError):
            UserUpdate(interests=["alerts"])

    def test_update_accepts_general_and_deduplicates(self):
        user = UserUpdate(interests=["general", "general", "tech"])
        self.assertEqual(user.interests, ["general", "tech"])


if __name__ == "__main__":
    unittest.main()
