"""The UnderCover backend."""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI

from backend import db, models, records

INSTRUCTIONS = Path(__file__).with_name("instructions.md")
WORDING = db.DATA / "policy_wording.md"


@asynccontextmanager
async def lifespan(_: FastAPI):
    db.init()
    yield


app = FastAPI(title="UnderCover", lifespan=lifespan)


@app.get("/api/health", operation_id="health")
def health() -> models.Health:
    """Check that the backend is running."""
    return models.Health(status="ok")


@app.get("/api/claims", operation_id="list_claims")
def list_claims() -> list[models.ClaimSummary]:
    """List the claims queue with where each claim stands."""
    with db.connect() as connection:
        return records.list_claims(connection)


@app.get("/api/claims/{claim_id}", operation_id="get_claim")
def get_claim(claim_id: str) -> models.Claim:
    """Get one claim in full, with its decision and payment."""
    with db.connect() as connection:
        return records.get_claim(connection, claim_id)


@app.get("/api/claims/{claim_id}/policy", operation_id="get_policy")
def get_policy(claim_id: str) -> models.Policy:
    """Get the policy a claim is made on, with its plan's limits."""
    with db.connect() as connection:
        return records.get_policy(connection, claim_id)


@app.get("/api/claims/{claim_id}/history", operation_id="get_claim_history")
def get_claim_history(claim_id: str) -> list[models.PreviousClaim]:
    """Get the customer's earlier claims."""
    with db.connect() as connection:
        return records.get_history(connection, claim_id)


@app.get("/api/handlers", operation_id="list_handlers")
def list_handlers() -> list[models.Handler]:
    """List the claims handlers."""
    with db.connect() as connection:
        return records.list_handlers(connection)


@app.get("/api/policy-wording", operation_id="get_policy_wording")
def get_policy_wording() -> models.Text:
    """Get the policy wording."""
    return models.Text(text=WORDING.read_text(encoding="utf-8"))


@app.get("/api/instructions", operation_id="get_instructions")
def get_instructions() -> models.Text:
    """Get the agent's instructions."""
    return models.Text(text=INSTRUCTIONS.read_text(encoding="utf-8"))
