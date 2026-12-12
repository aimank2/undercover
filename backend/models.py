"""The shapes the API takes and returns."""

from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, Field

Money = Annotated[
    float,
    Field(ge=0, allow_inf_nan=False),
    AfterValidator(lambda amount: round(amount, 2)),
]
Words = Annotated[str, Field(min_length=1)]
Status = Literal["waiting", "in_progress", "waiting_sign_off", "decided"]
Outcome = Literal["approve", "decline", "refer"]


class Health(BaseModel):
    status: str


class Text(BaseModel):
    text: str


class Item(BaseModel):
    description: str
    category: str
    amount: float


class Document(BaseModel):
    name: str
    type: str
    content: str


class Decision(BaseModel):
    decision: Outcome
    payout: float
    section: str
    reason: str
    decided_at: str


class Payment(BaseModel):
    amount: float
    paid_at: str


class SignOff(BaseModel):
    handler_id: str
    handler_name: str
    signed_at: str


class ClaimSummary(BaseModel):
    claim_id: str
    claim_type: str
    submitted_on: str
    summary: str
    amount_claimed: float
    status: Status
    decision: Outcome | None
    payout: float | None


class Claim(BaseModel):
    claim_id: str
    policy_id: str
    customer_id: str
    claim_type: str
    submitted_on: str
    incident_date: str
    incident_location: str
    summary: str
    story: str
    items: list[Item]
    amount_claimed: float
    documents: list[Document]
    status: Status
    thread_id: str | None
    decision: Decision | None
    payment: Payment | None
    sign_off: SignOff | None


class Trip(BaseModel):
    destination: str
    departs_on: str
    returns_on: str
    trip_cost: float


class Policy(BaseModel):
    policy_id: str
    customer_id: str
    plan: str
    add_ons: list[str]
    purchased_on: str
    sold_through: str
    trip: Trip
    travelers: list[str]
    status: str
    plan_limits: dict[str, str | float]


class PreviousClaim(BaseModel):
    claim_id: str
    filed_on: str
    incident_date: str
    claim_type: str
    summary: str
    outcome: str
    amount_paid: float


class Handler(BaseModel):
    handler_id: str
    name: str
    role: str


class Step(BaseModel):
    kind: str
    title: str
    detail: str
    at: str


class NewStep(BaseModel):
    kind: Words
    title: Words
    detail: str


class Start(BaseModel):
    thread_id: Words


class NewDecision(BaseModel):
    decision: Outcome
    payout: Money
    section: Words
    reason: Words


class NewPayment(BaseModel):
    amount: Money


class NewSignOff(BaseModel):
    handler_id: Words


class NewRun(BaseModel):
    claim_id: Words
    model: Words
    started_at: Words
    input_tokens: int = Field(ge=0)
    output_tokens: int = Field(ge=0)
    cost: float | None = Field(ge=0, allow_inf_nan=False)
    seconds: float = Field(ge=0)


class Run(NewRun):
    decision: Outcome | None
    payout: float | None


class ModelScore(BaseModel):
    model: str
    claims_scored: int
    correct: int
    cost_per_task: float | None
    scored_at: str
