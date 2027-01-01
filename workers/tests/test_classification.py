"""Unit tests for rule-scope classification guard and labelled examples.

Run from the repo root:
    python -m unittest discover -s workers/tests -p "test_*.py" -v
"""

import json
import sys
import unittest
from pathlib import Path
from unittest import mock

REPO_ROOT = Path(__file__).resolve().parents[2]
WORKERS_DIR = Path(__file__).resolve().parents[1]
for path in (str(REPO_ROOT), str(WORKERS_DIR)):
    if path not in sys.path:
        sys.path.insert(0, path)

import processor_classify  # noqa: E402
from processor_classify import (  # noqa: E402
    CLASSIFICATION_PROMPT,
    ClassificationOutput,
    classify_item,
    normalize_classification,
)
from shared.categories import (  # noqa: E402
    VALID_NEWS_CATEGORIES,
    normalize_news_categories,
)

FIXTURE = REPO_ROOT / "evals" / "rule_scope_evaluation_set.json"


class RuleScopeFixtureTests(unittest.TestCase):
    def setUp(self):
        self.cases = json.loads(FIXTURE.read_text(encoding="utf-8"))["cases"]

    def test_fixture_has_kvic_and_at_least_ten_other_labelled_examples(self):
        self.assertGreaterEqual(len(self.cases), 12)
        self.assertTrue(any("KVIC" in c["title"] and "Khadi Sales" in c["title"] for c in self.cases))
        others = [c for c in self.cases if "KVIC" not in c["title"]]
        self.assertGreaterEqual(len(others), 10)

    def test_fixture_has_both_rules_and_non_rules(self):
        rules = [c for c in self.cases if c["is_rule"]]
        non_rules = [c for c in self.cases if not c["is_rule"]]
        self.assertGreaterEqual(len(rules), 5)
        self.assertGreaterEqual(len(non_rules), 5)
        for case in self.cases:
            if case["is_rule"]:
                self.assertEqual(case["expected_interest"], "rules")
            else:
                self.assertNotEqual(case["expected_interest"], "rules")

    def test_kvic_is_labelled_non_rule(self):
        kvic = next(c for c in self.cases if "KVIC" in c["title"])
        self.assertFalse(kvic["is_rule"])
        self.assertEqual(kvic["expected_interest"], "general")

    def test_prompt_states_rule_definition_and_exclusions(self):
        prompt = CLASSIFICATION_PROMPT.lower()
        for required in ("obligation", "right", "fee", "fine", "deadline", "scheme"):
            self.assertIn(required, prompt)
        self.assertIn("sales figures", prompt)
        self.assertIn("achievements", prompt)
        self.assertIn("rule_change", prompt)
        self.assertIn("general", prompt)
        self.assertIn("alerts", prompt)
        self.assertIn("in_scope", prompt)

    def test_fixture_has_mumbai_out_of_scope_and_student_alert_examples(self):
        mumbai = next(c for c in self.cases if "Mumbai" in c["title"])
        self.assertFalse(mumbai.get("in_scope", True))
        alerts = [c for c in self.cases if c["expected_interest"] == "alerts"]
        self.assertGreaterEqual(len(alerts), 2)
        self.assertTrue(any(c.get("in_scope", True) for c in alerts))


class RuleScopeGuardTests(unittest.TestCase):
    def _output(self, **overrides):
        base = {
            "in_scope": True,
            "region": "central",
            "rule_change": False,
            "interest": "general",
            "stage": "reported",
            "affected_profiles": None,
            "affects_you_reason": None,
        }
        base.update(overrides)
        return base

    def test_non_rule_with_rules_interest_is_downgraded(self):
        raw = normalize_classification(self._output(rule_change=False, interest="rules"))
        self.assertEqual(raw["interest"], "general")
        result = ClassificationOutput.model_validate(raw)
        self.assertFalse(result.rule_change)
        self.assertNotEqual(result.interest, "rules")

    def test_output_can_be_parsed_for_non_rule(self):
        result = ClassificationOutput.model_validate(
            self._output(rule_change=False, interest="rules")
        )
        # Schema allows the raw combination, guard handles it before saving.
        self.assertEqual(result.interest, "rules")

    def test_real_rule_stays_rules(self):
        raw = normalize_classification(
            self._output(rule_change=True, interest="rules", stage="proposed")
        )
        self.assertEqual(raw["interest"], "rules")
        self.assertTrue(raw["rule_change"])

    def test_rule_change_string_bool_is_normalized(self):
        self.assertIs(normalize_classification(self._output(rule_change="false"))["rule_change"], False)
        self.assertIs(normalize_classification(self._output(rule_change="true"))["rule_change"], True)

    def test_in_scope_string_bool_is_normalized(self):
        self.assertIs(normalize_classification(self._output(in_scope="false"))["in_scope"], False)
        self.assertIs(normalize_classification(self._output(in_scope="true"))["in_scope"], True)

    def test_classify_item_applies_guard_before_saving(self):
        fake = self._output(rule_change=False, interest="rules")
        with mock.patch.object(
            processor_classify, "complete_json", return_value=json.dumps(fake)
        ):
            result = classify_item(object(), "KVIC sales report", "", source="PIB")
        self.assertIsNotNone(result)
        self.assertNotEqual(result.interest, "rules")
        self.assertFalse(result.rule_change)

    def test_exam_date_change_becomes_student_alert_not_rule(self):
        fake = self._output(rule_change=True, interest="rules", stage="changed")
        with mock.patch.object(
            processor_classify, "complete_json", return_value=json.dumps(fake)
        ):
            result = classify_item(
                object(),
                "Karnataka teacher recruitment 2027: Exam postponed to February 15",
                "The recruitment exam has been rescheduled.",
                source="Education Times",
            )
        self.assertIsNotNone(result)
        self.assertFalse(result.rule_change)
        self.assertEqual(result.interest, "alerts")
        self.assertEqual(result.affected_profiles, ["student"])
        self.assertTrue(result.in_scope)

    def test_school_closure_becomes_student_alert_not_rule(self):
        raw = normalize_classification(
            self._output(rule_change=True, interest="rules"),
            title="Karnataka schools closed tomorrow due to heavy rain",
            excerpt="The district administration declared a holiday for schools.",
            source="Karnataka Education Department",
        )
        result = ClassificationOutput.model_validate(raw)
        self.assertFalse(result.rule_change)
        self.assertEqual(result.interest, "alerts")
        self.assertEqual(result.affected_profiles, ["student"])

    def test_school_holiday_split_across_title_and_excerpt_is_alert(self):
        raw = normalize_classification(
            self._output(rule_change=True, interest="rules"),
            title="Karnataka schools",
            excerpt="Holiday declared for all schools tomorrow due to rain.",
            source="Karnataka Education Department",
        )
        result = ClassificationOutput.model_validate(raw)
        self.assertFalse(result.rule_change)
        self.assertEqual(result.interest, "alerts")
        self.assertEqual(result.affected_profiles, ["student"])

    def test_mumbai_advisory_is_out_of_scope(self):
        fake = self._output(rule_change=True, interest="rules")
        with mock.patch.object(
            processor_classify, "complete_json", return_value=json.dumps(fake)
        ):
            result = classify_item(
                object(),
                "Mumbai New Year Traffic Advisory: Road Closures & No-Parking",
                "Mumbai traffic advisory: temporary road closures and vehicle restrictions announced.",
                source="NDTV - India News",
            )
        self.assertIsNotNone(result)
        self.assertFalse(result.in_scope)
        self.assertFalse(result.rule_change)
        self.assertNotEqual(result.interest, "rules")

    def test_other_state_government_story_is_out_of_scope(self):
        raw = normalize_classification(
            self._output(in_scope=True, rule_change=False, interest="general"),
            title="Telangana's Rs 30,000-Crore Plan to Brace for El Nino",
            excerpt="The state had adopted an Assembly resolution in advance.",
            source="NDTV - India News",
        )
        self.assertFalse(raw["in_scope"])

    def test_delhi_local_police_story_is_out_of_scope(self):
        raw = normalize_classification(
            self._output(in_scope=True, rule_change=False, interest="general"),
            title="Delhi Police arrest two in robbery case",
            excerpt="",
            source="NDTV - India News",
        )
        self.assertFalse(raw["in_scope"])

    def test_noida_closure_is_out_of_scope_even_when_alert(self):
        raw = normalize_classification(
            self._output(in_scope=True, rule_change=True, interest="rules"),
            title="Schools Closed Up To Class 8 In Noida For A Week Due To Severe Cold",
            excerpt="Noida schools closed: The District Basic Education Officer issued an order.",
            source="NDTV - India News",
        )
        result = ClassificationOutput.model_validate(raw)
        self.assertFalse(result.in_scope)
        self.assertFalse(result.rule_change)
        self.assertEqual(result.interest, "alerts")

    def test_central_story_mentioning_mumbai_stays_in_scope(self):
        raw = normalize_classification(
            self._output(in_scope=True, rule_change=False, interest="general"),
            title="Central government launches new urban scheme in Mumbai",
            excerpt="The Union Ministry launched the national scheme.",
            source="Press Information Bureau (PIB)",
        )
        self.assertTrue(raw["in_scope"])


class NewsCategoryTests(unittest.TestCase):
    def _output(self, **overrides):
        base = {
            "in_scope": True,
            "region": "central",
            "rule_change": False,
            "interest": "general",
            "stage": "reported",
            "affected_profiles": None,
            "affects_you_reason": None,
            "news_categories": None,
        }
        base.update(overrides)
        return base

    def test_valid_categories_are_deduplicated_and_ordered(self):
        self.assertEqual(
            normalize_news_categories(["ai", "tech", "ai", "world", "tech"]),
            ["tech", "world", "ai"],
        )

    def test_topic_interest_becomes_category(self):
        self.assertEqual(
            normalize_news_categories([], interest="tech"),
            ["tech"],
        )
        self.assertEqual(
            normalize_news_categories([], interest="politics"),
            ["politics"],
        )
        # rules/general/alerts are not categories themselves.
        self.assertEqual(normalize_news_categories([], interest="rules"), [])
        self.assertEqual(normalize_news_categories([], interest="general"), [])
        self.assertEqual(normalize_news_categories([], interest="alerts"), [])

    def test_karnataka_region_and_text_become_karnataka_category(self):
        self.assertEqual(
            normalize_news_categories([], region="karnataka"),
            ["karnataka"],
        )
        self.assertEqual(
            normalize_news_categories([], region="central", title="Bengaluru traffic update"),
            ["karnataka", "bengaluru"],
        )

    def test_ai_text_becomes_ai_category(self):
        self.assertEqual(
            normalize_news_categories([], title="AI skilling initiative launches"),
            ["ai"],
        )
        self.assertEqual(
            normalize_news_categories([], title="Machine learning policy draft"),
            ["ai"],
        )
        self.assertEqual(
            normalize_news_categories([], title="Generative AI guidelines issued"),
            ["ai"],
        )

    def test_world_is_model_assigned_only(self):
        # Deterministic helper never guesses "world" from text.
        self.assertEqual(
            normalize_news_categories([], title="United Nations climate summit"),
            [],
        )
        self.assertEqual(
            normalize_news_categories(["world"], title="UN climate summit"),
            ["world"],
        )

    def test_multiple_categories_combined(self):
        self.assertEqual(
            normalize_news_categories(
                ["world"],
                interest="tech",
                region="karnataka",
                title="Bengaluru AI policy announced",
            ),
            ["tech", "world", "karnataka", "bengaluru", "ai"],
        )

    def test_classify_item_fills_categories(self):
        fake = self._output(rule_change=False, interest="tech")
        fake["news_categories"] = ["world"]
        with mock.patch.object(
            processor_classify, "complete_json", return_value=json.dumps(fake)
        ):
            result = classify_item(
                object(),
                "Bengaluru AI skilling scheme announced",
                "Karnataka launches an AI training programme.",
                source="Karnataka IT Department",
            )
        self.assertIsNotNone(result)
        self.assertIn("tech", result.news_categories)
        self.assertIn("karnataka", result.news_categories)
        self.assertIn("bengaluru", result.news_categories)
        self.assertIn("ai", result.news_categories)
        self.assertIn("world", result.news_categories)


if __name__ == "__main__":
    unittest.main()
