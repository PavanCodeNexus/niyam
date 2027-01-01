"""
Evaluation test for rule-vs-non-rule classification.

Runs after every prompt or model change and checks:
- KVIC sales report and other reports/achievements are NOT rules
- rule changes (obligation/right/fee/fine/deadline/scheme) ARE rules
- the classifier's rule_change flag agrees with the labelled interest
"""

import json
import os
import sys

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from workers.processor_classify import classify_item, create_client

EVAL_FILE = os.path.join(os.path.dirname(__file__), "rule_scope_evaluation_set.json")


def run_evaluation():
    with open(EVAL_FILE, encoding="utf-8") as f:
        cases = json.load(f)["cases"]

    provider, client = create_client()
    print(f"Provider: {provider}")

    correct = 0
    results = []

    for case in cases:
        classification = classify_item(
            client,
            case["title"],
            case.get("excerpt") or "",
            source=case.get("source"),
            provider=provider,
        )

        if classification is None:
            results.append({"id": case["id"], "status": "failed", "actual": None})
            continue

        actual_is_rule = classification.interest == "rules"
        expected_in_scope = case.get("in_scope", True)
        checks = {
            "in_scope": classification.in_scope == expected_in_scope,
            "is_rule": actual_is_rule == case["is_rule"],
            "rule_change": classification.rule_change == case["is_rule"],
            # Interest only matters for items that survive the scope filter.
            "interest": (
                classification.interest == case["expected_interest"]
                if expected_in_scope
                else True
            ),
        }
        all_correct = all(checks.values())
        if all_correct:
            correct += 1

        results.append({
            "id": case["id"],
            "status": "passed" if all_correct else "failed",
            "expected": {
                "in_scope": expected_in_scope,
                "is_rule": case["is_rule"],
                "interest": case["expected_interest"],
            },
            "actual": {
                "in_scope": classification.in_scope,
                "is_rule": actual_is_rule,
                "rule_change": classification.rule_change,
                "interest": classification.interest,
                "stage": classification.stage,
            },
            "checks": checks,
        })

    accuracy = correct / len(cases) * 100
    print(f"Rule-scope Evaluation: {correct}/{len(cases)} correct ({accuracy:.1f}%)")
    for r in results:
        if r["status"] == "failed":
            print(f"  FAIL {r['id']}: expected {r['expected']}, got {r['actual']}")

    return {"total": len(cases), "correct": correct, "accuracy": accuracy, "results": results}


if __name__ == "__main__":
    result = run_evaluation()
    sys.exit(0 if result["correct"] == result["total"] else 1)
