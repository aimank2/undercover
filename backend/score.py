"""Score each model's runs against the handlers' decisions.

Run with `uv run -m backend.score`. The backend never imports this module, and only
the totals are saved, so no answer reaches the API or the agent.
"""

import json
import sys
from datetime import UTC, datetime
from pathlib import Path

from backend import db, history

ANSWERS = db.DATA / "evals" / "decisions.json"


def score(answers_path: Path) -> list[str]:
    """Save a score per model from its latest decided run on each claim."""
    answers = {
        row["claim_id"]: (row["decision"], round(row["payout"], 2))
        for row in json.loads(answers_path.read_text(encoding="utf-8"))
    }
    db.init()
    with db.connect() as connection:
        latest: dict[str, dict] = {}
        for run in history.list_runs(connection):
            if run.decision and run.claim_id in answers:
                latest.setdefault(run.model, {})[run.claim_id] = run
        connection.execute("DELETE FROM scores")
        lines = []
        for model, runs in latest.items():
            correct = sum(
                (run.decision, run.payout) == answers[claim_id]
                for claim_id, run in runs.items()
            )
            costs = [run.cost for run in runs.values() if run.cost is not None]
            connection.execute(
                "INSERT INTO scores VALUES (?, ?, ?, ?, ?)",
                [
                    model,
                    len(runs),
                    correct,
                    sum(costs) / len(costs) if costs else None,
                    datetime.now(UTC).isoformat(timespec="seconds"),
                ],
            )
            lines.append(f"{model}: {correct} of {len(runs)} claims match")
    return lines


if __name__ == "__main__":
    path = Path(sys.argv[1]) if sys.argv[1:] else ANSWERS
    print("\n".join(score(path)) or "No runs with a decision to score.")
