"""Resetting the queue for another test. The run history is never touched."""

import sqlite3

from fastapi import HTTPException


def _lock(db: sqlite3.Connection) -> None:
    """Block other writers, then refuse if the agent is working a claim."""
    db.execute("BEGIN IMMEDIATE")
    busy = db.execute(
        "SELECT claim_id FROM claims WHERE status = 'in_progress'"
    ).fetchone()
    if busy:
        raise HTTPException(
            409, f"{busy['claim_id']} is in progress. Reset when the agent is done."
        )


def reset_claims(db: sqlite3.Connection) -> None:
    _lock(db)
    db.execute("DELETE FROM decisions")
    db.execute("DELETE FROM payments")
    db.execute("DELETE FROM sign_offs")
    db.execute("DELETE FROM steps")
    db.execute("UPDATE claims SET status = 'waiting', thread_id = NULL")


def reset_sign_offs(db: sqlite3.Connection) -> None:
    _lock(db)
    db.execute(
        "DELETE FROM payments WHERE claim_id IN (SELECT claim_id FROM sign_offs)"
    )
    db.execute(
        "UPDATE claims SET status = 'waiting_sign_off' "
        "WHERE claim_id IN (SELECT claim_id FROM sign_offs)"
    )
    db.execute("DELETE FROM sign_offs")
