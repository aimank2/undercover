"""The history of every run of the agent, which no reset removes."""

import sqlite3

from backend import models, records


def add_run(db: sqlite3.Connection, run: models.NewRun) -> models.Run:
    """Save a run with the decision the backend holds for its claim, if any."""
    records.claim_row(db, run.claim_id)
    found = records.row(db, "SELECT * FROM decisions WHERE claim_id = ?", run.claim_id)
    saved = models.Run(
        **run.model_dump(),
        decision=found["decision"] if found else None,
        payout=found["payout"] if found else None,
    )
    fields = saved.model_dump()
    db.execute(
        "INSERT INTO runs (claim_id, model, started_at, input_tokens, output_tokens, "
        "cost, seconds, decision, payout) VALUES (:claim_id, :model, :started_at, "
        ":input_tokens, :output_tokens, :cost, :seconds, :decision, :payout)",
        fields,
    )
    return saved


def list_runs(db: sqlite3.Connection) -> list[models.Run]:
    rows = db.execute("SELECT * FROM runs ORDER BY id")
    return [models.Run(**dict(row)) for row in rows]


def list_scores(db: sqlite3.Connection) -> list[models.ModelScore]:
    rows = db.execute("SELECT * FROM scores ORDER BY model")
    return [models.ModelScore(**dict(row)) for row in rows]
