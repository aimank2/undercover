"""Working a claim: its states, its decision and its payment."""

import json
import sqlite3
from datetime import UTC, datetime

from fastapi import HTTPException

from backend import models, records


def _now() -> str:
    return datetime.now(UTC).isoformat(timespec="seconds")


def _move(db: sqlite3.Connection, claim_id: str, before: str, after: str) -> None:
    """Change a claim's status, only if it is still in the expected one."""
    records.claim_row(db, claim_id)
    moved = db.execute(
        "UPDATE claims SET status = ? WHERE claim_id = ? AND status = ?",
        [after, claim_id, before],
    )
    if not moved.rowcount:
        status = records.claim_row(db, claim_id)["status"].replace("_", " ")
        wanted = before.replace("_", " ")
        raise HTTPException(409, f"{claim_id} is {status}, not {wanted}")


def _limit(db: sqlite3.Connection) -> float:
    company = db.execute("SELECT data FROM company").fetchone()
    return json.loads(company["data"])["payout_approval_limit"]


def _pay(db: sqlite3.Connection, claim_id: str, amount: float) -> None:
    db.execute("INSERT INTO payments VALUES (?, ?, ?)", [claim_id, amount, _now()])


def start(db: sqlite3.Connection, claim_id: str, thread_id: str) -> None:
    _move(db, claim_id, "waiting", "in_progress")
    db.execute(
        "UPDATE claims SET thread_id = ? WHERE claim_id = ?", [thread_id, claim_id]
    )
    db.execute("DELETE FROM steps WHERE claim_id = ?", [claim_id])


def release(db: sqlite3.Connection, claim_id: str) -> None:
    _move(db, claim_id, "in_progress", "waiting")


def add_step(
    db: sqlite3.Connection, claim_id: str, step: models.NewStep
) -> models.Step:
    records.claim_row(db, claim_id)
    saved = models.Step(**step.model_dump(), at=_now())
    db.execute(
        "INSERT INTO steps (claim_id, kind, title, detail, at) VALUES (?, ?, ?, ?, ?)",
        [claim_id, saved.kind, saved.title, saved.detail, saved.at],
    )
    return saved


def list_steps(db: sqlite3.Connection, claim_id: str) -> list[models.Step]:
    records.claim_row(db, claim_id)
    rows = db.execute("SELECT * FROM steps WHERE claim_id = ? ORDER BY id", [claim_id])
    return [models.Step(**dict(row)) for row in rows]


def decide(db: sqlite3.Connection, claim_id: str, decision: models.NewDecision) -> None:
    approved = decision.decision == "approve"
    if approved != (decision.payout > 0):
        raise HTTPException(
            422, "An approval needs a payout above 0; otherwise the payout is 0"
        )
    held = decision.payout > _limit(db)
    _move(db, claim_id, "in_progress", "waiting_sign_off" if held else "decided")
    db.execute(
        "INSERT INTO decisions VALUES (?, ?, ?, ?, ?, ?)",
        [
            claim_id,
            decision.decision,
            decision.payout,
            decision.section,
            decision.reason,
            _now(),
        ],
    )


def pay(db: sqlite3.Connection, claim_id: str, amount: float) -> None:
    """Pay a claim. This is where the sign-off rule is enforced."""
    claim = records.get_claim(db, claim_id)
    decision = claim.decision
    if not decision or decision.decision != "approve":
        raise HTTPException(409, f"{claim_id} is not approved")
    if claim.payment:
        raise HTTPException(409, f"{claim_id} is already paid")
    if amount != decision.payout:
        raise HTTPException(409, f"The payout is {decision.payout:.2f}")
    limit = _limit(db)
    if decision.payout > limit and not claim.sign_off:
        raise HTTPException(
            409, f"A payout over ${limit:,.0f} needs a handler's sign-off"
        )
    _pay(db, claim_id, amount)


def sign_off(db: sqlite3.Connection, claim_id: str, handler_id: str) -> None:
    handler = records.row(
        db, "SELECT data FROM handlers WHERE handler_id = ?", handler_id
    )
    if not handler or not json.loads(handler["data"])["can_approve_over_limit"]:
        raise HTTPException(409, f"{handler_id} cannot sign off payments")
    _move(db, claim_id, "waiting_sign_off", "decided")
    db.execute("INSERT INTO sign_offs VALUES (?, ?, ?)", [claim_id, handler_id, _now()])
    decision = records.row(db, "SELECT * FROM decisions WHERE claim_id = ?", claim_id)
    if decision:
        _pay(db, claim_id, decision["payout"])
