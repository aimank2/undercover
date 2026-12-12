"""The UnderCover backend."""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI

from backend import claims, db, history, models, records, resets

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


@app.post("/api/claims/{claim_id}/start", operation_id="start_claim")
def start_claim(claim_id: str, start: models.Start) -> models.Claim:
    """Take a waiting claim to work on it."""
    with db.connect() as connection:
        claims.start(connection, claim_id, start.thread_id)
        return records.get_claim(connection, claim_id)


@app.post("/api/claims/{claim_id}/release", operation_id="release_claim")
def release_claim(claim_id: str) -> models.Claim:
    """Put a claim with no decision back in the queue."""
    with db.connect() as connection:
        claims.release(connection, claim_id)
        return records.get_claim(connection, claim_id)


@app.post("/api/claims/{claim_id}/steps", operation_id="add_step")
def add_step(claim_id: str, step: models.NewStep) -> models.Step:
    """Record one thing the agent did on a claim."""
    with db.connect() as connection:
        return claims.add_step(connection, claim_id, step)


@app.get("/api/claims/{claim_id}/steps", operation_id="list_steps")
def list_steps(claim_id: str) -> list[models.Step]:
    """List what the agent did on a claim, oldest first."""
    with db.connect() as connection:
        return claims.list_steps(connection, claim_id)


@app.post("/api/claims/{claim_id}/decision", operation_id="record_decision")
def record_decision(claim_id: str, decision: models.NewDecision) -> models.Claim:
    """Approve, decline or refer a claim that is in progress."""
    with db.connect() as connection:
        claims.decide(connection, claim_id, decision)
        return records.get_claim(connection, claim_id)


@app.post("/api/claims/{claim_id}/payment", operation_id="pay_claim")
def pay_claim(claim_id: str, payment: models.NewPayment) -> models.Claim:
    """Pay an approved claim its payout."""
    with db.connect() as connection:
        claims.pay(connection, claim_id, payment.amount)
        return records.get_claim(connection, claim_id)


@app.post("/api/claims/{claim_id}/sign-off", operation_id="sign_off_claim")
def sign_off_claim(claim_id: str, sign_off: models.NewSignOff) -> models.Claim:
    """Sign off a payout over the limit, which pays it."""
    with db.connect() as connection:
        claims.sign_off(connection, claim_id, sign_off.handler_id)
        return records.get_claim(connection, claim_id)


@app.post("/api/runs", operation_id="add_run")
def add_run(run: models.NewRun) -> models.Run:
    """Record the tokens, cost and time of one run of the agent on a claim."""
    with db.connect() as connection:
        return history.add_run(connection, run)


@app.get("/api/runs", operation_id="list_runs")
def list_runs() -> list[models.Run]:
    """List every run of the agent, oldest first."""
    with db.connect() as connection:
        return history.list_runs(connection)


@app.post("/api/reset/claims", operation_id="reset_claims")
def reset_claims() -> list[models.ClaimSummary]:
    """Put every claim back in the queue as if never worked."""
    with db.connect() as connection:
        resets.reset_claims(connection)
        return records.list_claims(connection)


@app.post("/api/reset/sign-offs", operation_id="reset_sign_offs")
def reset_sign_offs() -> list[models.ClaimSummary]:
    """Undo every sign-off and the payment it released."""
    with db.connect() as connection:
        resets.reset_sign_offs(connection)
        return records.list_claims(connection)


@app.get("/api/model-scores", operation_id="list_model_scores")
def list_model_scores() -> list[models.ModelScore]:
    """List each model's score and cost per task, as totals only."""
    with db.connect() as connection:
        return history.list_scores(connection)
