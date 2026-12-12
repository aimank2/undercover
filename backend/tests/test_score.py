import ast
import json
from pathlib import Path

import pytest

from backend.score import score

ANSWERS = [
    {"claim_id": "CLM-1001", "decision": "approve", "payout": 100.0},
    {"claim_id": "CLM-1002", "decision": "decline", "payout": 0.0},
    {"claim_id": "CLM-1003", "decision": "approve", "payout": 50.0},
]


@pytest.fixture
def answers(tmp_path):
    path = tmp_path / "answers.json"
    path.write_text(json.dumps(ANSWERS), encoding="utf-8")
    return path


def run(client, claim_id, outcome, cost, model="a/paid"):
    """Work one claim and save the run, then put the queue back."""
    url = f"/api/claims/{claim_id}"
    decision, payout = outcome
    client.post(f"{url}/start", json={"thread_id": "t"})
    if decision:
        body = {
            "decision": decision,
            "payout": payout,
            "section": "5",
            "reason": "Ok.",
        }
        client.post(f"{url}/decision", json=body)
    else:
        client.post(f"{url}/release")
    record = {
        "claim_id": claim_id,
        "model": model,
        "started_at": "2026-07-01T00:00:00+00:00",
        "input_tokens": 1,
        "output_tokens": 1,
        "cost": cost,
        "seconds": 1,
    }
    client.post("/api/runs", json=record)
    client.post("/api/reset/claims")


def test_scores_the_latest_decided_run(client, answers):
    run(client, "CLM-1001", ("decline", 0), 0.5)
    run(client, "CLM-1001", ("approve", 100), 0.1)
    run(client, "CLM-1001", (None, 0), 9.0)
    run(client, "CLM-1002", ("approve", 10), 0.3)
    run(client, "CLM-1003", ("approve", 40), None)
    run(client, "CLM-1001", ("approve", 100), 0, model="b/free")

    assert score(answers) == [
        "a/paid: 1 of 3 claims match",
        "b/free: 1 of 1 claims match",
    ]
    paid, free = client.get("/api/model-scores").json()
    assert (paid["claims_scored"], paid["correct"]) == (3, 1)
    assert paid["cost_per_task"] == pytest.approx(0.2)
    assert free["cost_per_task"] == 0
    assert set(paid) == {
        "model",
        "claims_scored",
        "correct",
        "cost_per_task",
        "scored_at",
    }


def test_unknown_cost(client, answers):
    run(client, "CLM-1001", ("approve", 100), None)
    score(answers)
    assert client.get("/api/model-scores").json()[0]["cost_per_task"] is None


def test_the_backend_never_imports_the_scorer():
    for path in Path("backend").glob("*.py"):
        if path.name == "score.py":
            continue
        for node in ast.walk(ast.parse(path.read_text(encoding="utf-8"))):
            if isinstance(node, ast.Import | ast.ImportFrom):
                names = [alias.name for alias in node.names]
                module = getattr(node, "module", "") or ""
                assert not any("score" in name.split(".") for name in names), path
                assert "score" not in module.split("."), path
