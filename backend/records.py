"""Reading UnderCover's records."""

import json
import sqlite3

from fastapi import HTTPException

from backend import models


def row(db: sqlite3.Connection, query: str, key: str) -> sqlite3.Row | None:
    return db.execute(query, [key]).fetchone()


def claim_row(db: sqlite3.Connection, claim_id: str) -> sqlite3.Row:
    found = row(db, "SELECT * FROM claims WHERE claim_id = ?", claim_id)
    if not found:
        raise HTTPException(404, f"No claim {claim_id}")
    return found


def list_claims(db: sqlite3.Connection) -> list[models.ClaimSummary]:
    rows = db.execute(
        "SELECT c.data, c.status, d.decision, d.payout FROM claims c "
        "LEFT JOIN decisions d USING (claim_id) ORDER BY c.claim_id"
    )
    return [
        models.ClaimSummary(
            **json.loads(found["data"])
            | {key: found[key] for key in ("status", "decision", "payout")}
        )
        for found in rows
    ]


def get_claim(db: sqlite3.Connection, claim_id: str) -> models.Claim:
    found = claim_row(db, claim_id)
    decision = row(db, "SELECT * FROM decisions WHERE claim_id = ?", claim_id)
    payment = row(db, "SELECT * FROM payments WHERE claim_id = ?", claim_id)
    sign_off = row(
        db,
        "SELECT s.*, json_extract(h.data, '$.name') AS handler_name "
        "FROM sign_offs s JOIN handlers h USING (handler_id) WHERE claim_id = ?",
        claim_id,
    )
    return models.Claim(
        **json.loads(found["data"])
        | {
            "status": found["status"],
            "thread_id": found["thread_id"],
            "decision": decision and dict(decision),
            "payment": payment and dict(payment),
            "sign_off": sign_off and dict(sign_off),
        }
    )


def get_policy(db: sqlite3.Connection, claim_id: str) -> models.Policy:
    claim = json.loads(claim_row(db, claim_id)["data"])
    policy = json.loads(
        db.execute(
            "SELECT data FROM policies WHERE policy_id = ?", [claim["policy_id"]]
        ).fetchone()["data"]
    )
    plan = db.execute(
        "SELECT data FROM plans WHERE plan = ?", [policy["plan"]]
    ).fetchone()
    return models.Policy(**policy, plan_limits=json.loads(plan["data"]))


def get_history(db: sqlite3.Connection, claim_id: str) -> list[models.PreviousClaim]:
    claim = json.loads(claim_row(db, claim_id)["data"])
    customer = db.execute(
        "SELECT data FROM customers WHERE customer_id = ?", [claim["customer_id"]]
    ).fetchone()
    return [
        models.PreviousClaim(**previous)
        for previous in json.loads(customer["data"])["previous_claims"]
    ]


def list_handlers(db: sqlite3.Connection) -> list[models.Handler]:
    rows = db.execute("SELECT data FROM handlers ORDER BY handler_id")
    return [models.Handler(**json.loads(found["data"])) for found in rows]
