"""
Evaluation test for LLM classification.
Runs after every prompt or model change.
Validates against 30 hand-labelled rules.
"""

import json
import os
import sys

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from workers.processor_classify import classify_item, create_client
from workers.shared.supabase_client import get_supabase_admin

EVAL_FILE = os.path.join(os.path.dirname(__file__), "30_rules_evaluation_set.json")


def run_evaluation():
    """Run classification evaluation against the 30-rule set."""
    with open(EVAL_FILE) as f:
        eval_set = json.load(f)

    rules = eval_set["rules"]
    provider, client = create_client()
    print(f"Provider: {provider}")

    correct = 0
    failed = 0
    results = []

    for rule in rules:
        classification = classify_item(
            client,
            rule["title"],
            rule["excerpt"],
            source=rule.get("source"),
            provider=provider,
        )

        if classification is None:
            failed += 1
            results.append({
                "id": rule["id"],
                "status": "failed",
                "expected": rule,
                "actual": None,
            })
            continue

        # Check key fields
        checks = {
            "region": classification.region == rule["region"],
            "interest": classification.interest == rule["interest"],
            "stage": classification.stage == rule["stage"],
        }
        all_correct = all(checks.values())

        if all_correct:
            correct += 1
        else:
            failed += 1

        results.append({
            "id": rule["id"],
            "status": "passed" if all_correct else "failed",
            "expected": {k: rule[k] for k in checks},
            "actual": {k: getattr(classification, k) for k in checks},
            "checks": checks,
        })

    accuracy = correct / len(rules) * 100
    print(f"Classification Evaluation: {correct}/{len(rules)} correct ({accuracy:.1f}%)")
    print(f"Failed: {failed}")

    for r in results:
        if r["status"] == "failed":
            print(f"  FAIL {r['id']}: expected {r['expected']}, got {r['actual']}")

    return {
        "total": len(rules),
        "correct": correct,
        "failed": failed,
        "accuracy": accuracy,
        "results": results,
    }


if __name__ == "__main__":
    run_evaluation()
