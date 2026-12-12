"""The SQLite database, seeded from data/ when it does not exist."""

import json
import os
import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"

SCHEMA = """
CREATE TABLE company (data TEXT NOT NULL);
CREATE TABLE claims (
    claim_id TEXT PRIMARY KEY,
    data TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'waiting',
    thread_id TEXT
);
CREATE TABLE policies (policy_id TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE customers (customer_id TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE plans (plan TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE handlers (handler_id TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE decisions (
    claim_id TEXT PRIMARY KEY,
    decision TEXT NOT NULL,
    payout REAL NOT NULL,
    section TEXT NOT NULL,
    reason TEXT NOT NULL,
    decided_at TEXT NOT NULL
);
CREATE TABLE payments (
    claim_id TEXT PRIMARY KEY,
    amount REAL NOT NULL,
    paid_at TEXT NOT NULL
);
CREATE TABLE sign_offs (
    claim_id TEXT PRIMARY KEY,
    handler_id TEXT NOT NULL,
    signed_at TEXT NOT NULL
);
CREATE TABLE steps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    claim_id TEXT NOT NULL,
    kind TEXT NOT NULL,
    title TEXT NOT NULL,
    detail TEXT NOT NULL,
    at TEXT NOT NULL
);
"""


def path() -> Path:
    return Path(os.getenv("UNDERCOVER_DB") or ROOT / "undercover.db")


@contextmanager
def connect() -> Iterator[sqlite3.Connection]:
    """Open the database for one transaction."""
    connection = sqlite3.connect(path())
    connection.row_factory = sqlite3.Row
    try:
        with connection:
            yield connection
    finally:
        connection.close()


def _load(name: str):
    return json.loads((DATA / name).read_text(encoding="utf-8"))


def _seed(db: sqlite3.Connection) -> None:
    db.execute("INSERT INTO company VALUES (?)", [json.dumps(_load("company.json"))])
    db.executemany(
        "INSERT INTO claims (claim_id, data) VALUES (?, ?)",
        [(row["claim_id"], json.dumps(row)) for row in _load("claims.json")],
    )
    for query, rows, key in [
        ("INSERT INTO policies VALUES (?, ?)", _load("policies.json"), "policy_id"),
        ("INSERT INTO customers VALUES (?, ?)", _load("customers.json"), "customer_id"),
        ("INSERT INTO plans VALUES (?, ?)", _load("plans.json")["plans"], "plan"),
        ("INSERT INTO handlers VALUES (?, ?)", _load("handlers.json"), "handler_id"),
    ]:
        db.executemany(query, [(row[key], json.dumps(row)) for row in rows])


def init() -> None:
    """Create and seed the database. UNDERCOVER_RESET rebuilds it."""
    if os.getenv("UNDERCOVER_RESET"):
        path().unlink(missing_ok=True)
    if path().exists():
        return
    with connect() as db:
        db.executescript(SCHEMA)
        _seed(db)
