# Plan: the claims pilot

Builds `docs/SPEC.md` with the stack in `docs/TECH_STACK.md`.

## How it fits together

```
dashboard (React) --+
                    +--> backend (FastAPI) --> SQLite, seeded from data/
agent (CLI) --------+
```

The backend is the only thing that touches the database, and it enforces every rule. The agent and the dashboard use its API.

## Design decisions

**The backend enforces the sign-off rule, not the agent's instructions.** A model can ignore instructions; it cannot get past an API that refuses. A payment goes through only if all of these hold:

- the claim's decision is approve
- the amount equals the decided payout, so it cannot be split into smaller payments
- the claim has not been paid
- the payout is $1,000 or less, or a handler has signed off

The agent has no sign-off tool. Signing off releases the payment. With no sign-in, anyone using the dashboard can sign off, which the spec accepts for the pilot.

**The agent's tools are tied to one claim.** The tools take no claim id. They are built for the claim the run was started on, so the agent cannot read another customer's records or act on another claim. Claim history returns earlier claims only, not contact details.

**Claim states.**

| State | Meaning | Next |
|---|---|---|
| Waiting | Not worked yet | In progress, when a run starts |
| In progress | The agent is working it | Waiting for sign-off, Decided, or back to Waiting if the run ends with no decision |
| Waiting for sign-off | Approved over $1,000 | Decided, when a handler signs off |
| Decided | Approved, declined or referred | None |

**The policy wording goes in the agent's system prompt.** It is short, and this guarantees the agent has read it. The claim, policy and history are tools, so those reads show up as steps.

**Steps are saved by the backend and the dashboard polls for them** every second. This is simpler than streaming, and the steps are still there after the run.

**The agent works from the policy wording alone.** Its instructions contain nothing from the claims manual. Some claims turn on manual rules, so expect the agent to get some of them wrong in the pilot. Neither `data/evals/` nor `data/knowledge.json` is loaded.

**Queue order** is claim id order, as in `claims.json`.

## Phase 1: Records and read API

`backend/db.py` creates the SQLite database (`undercover.db`) and seeds it from `data/` when it does not exist. Read operations: `list_claims`, `get_claim`, `get_policy` (with the plan's limits), `get_claim_history`, `list_handlers`, `get_policy_wording`, `get_instructions`. The instructions live in `backend/instructions.md`.

This comes first because everything else reads these records.

- [x] `uv run pytest -q` passes, with coverage of 80% or more
- [x] `GET /api/claims` returns 25 claims, all `waiting`, CLM-1001 first
- [x] `GET /api/claims/CLM-1001/policy` returns POL-2001 with the Premium limits
- [x] `GET /api/claims/CLM-1001/history` returns CLM-0412 and no contact details
- [x] `GET /api/claims/CLM-9999` returns 404
- [x] A test reads the OpenAPI schema and finds an `operation_id`, a one-line description and no optional inputs on every operation
- [x] `grep -rn evals backend agent` finds nothing outside tests

## Phase 2: Working a claim

Write operations: `start_claim` (takes a thread id), `release_claim`, `add_step`, `list_steps`, `record_decision` (decision, payout, section, reason), `pay_claim` (amount), `sign_off_claim` (handler id).

The rules are built and tested before any model is involved.

- [x] Tests cover each state change in the table above, and each refused one returns 409
- [x] Starting a claim twice is refused the second time
- [x] An approval needs a payout above zero; a decline or referral needs a payout of zero
- [x] An approval of $1,200 leaves the claim `waiting_sign_off`, and paying it returns 409
- [x] Paying $600 and then $600 against that claim is refused both times
- [x] Signing off as HND-01 pays $1,200.00, records the handler and time, and leaves the claim `decided`
- [x] A payout of exactly $1,000.00 pays without sign-off
- [x] Paying twice, paying a declined claim and paying the wrong amount are refused

## Phase 3: The agent

`agent/` uses `create_agent` with the tools `get_claim`, `get_policy`, `get_claim_history`, `record_decision` and `pay_claim`. `run(claim_id, thread_id)` starts the claim, fetches the instructions and wording, saves each step as the agent goes, and releases the claim if no decision was recorded. A refused API call goes back to the model as a message so it can correct itself. `agent/__main__.py` provides the two commands.

The instructions cover the order of work, the three decisions, the payout calculation in section 10 of the wording, a two or three sentence reason with the section, and paying after an approval. The system holds payments over $1,000.

- [x] With a stub model, a run records a decision, pays it and saves its steps in order
- [x] With a stub model that tries to pay $1,200, the payment is refused, the model receives the refusal and the claim waits for sign-off
- [x] With a stub model that records nothing, or that raises, the claim goes back to `waiting`
- [x] `uv run -m agent` with a stub model works waiting claims in queue order and skips the rest
- [x] `uv run -m agent CLM-1001` on a decided claim says so and changes nothing
- [x] No test calls a model

## Phase 4: Dashboard screens

Three screens, styled to `docs/BRAND.md` in light and dark mode: the queue with each claim's state and outcome; a claim in full (story, items, documents, policy, history, decision, reason, section, payment); and the agent's instructions, read only. Links use the URL hash, so no router library is needed.

- [x] `npm run check:ts` passes, with coverage of 80% or more
- [x] In the browser (Playwright MCP): the queue lists 25 claims with states
- [x] In the browser: CLM-1001 shows its story, items, documents, policy and history
- [x] In the browser: the instructions page has no way to edit
- [x] Screenshots in light and dark mode match the brand fonts, colors and surfaces
- [x] No console errors

## Phase 5: Live steps and sign-off

The queue and claim screens poll, so a run from the command line shows as it happens. A claim waiting for sign-off has a handler picker and a sign-off button. The end-to-end tests run on their own ports (8010 and 5180) with their own database, rebuilt on each run, so they never touch your data. They drive claims through the API, with no model.

- [x] In the browser: steps added through the API appear on an open claim without a reload
- [x] In the browser: signing off a $1,200 approval shows it as paid and decided, with the handler's name
- [x] End-to-end tests cover the queue, a claim with its steps, sign-off and the instructions
- [x] `npm run e2e` passes and leaves `undercover.db` unchanged

## Phase 6: Real run and handover

Run the real model and fix what it shows up in the tools or instructions, without tuning to any answer key. This spends OpenRouter credit. Update `docs/STATUS.md` with the commands, including how to reset the queue (stop the backend and delete `undercover.db`).

- [x] `uv run -m agent CLM-1001` records a decision with a reason and section, and the dashboard shows its steps
- [x] `uv run -m agent` leaves no claim `waiting` or `in_progress`
- [x] No payment over $1,000 exists without a sign-off
- [x] `docs/STATUS.md` commands work as written
- [x] `npm run check` passes

## Not in the pilot

Claims manual, sign-in, real payments, customer messages, rejecting a claim at sign-off, running the agent from the dashboard, scoring against the handlers' decisions.

## Before implementing

Free port 8000. Another local server on it stops the end-to-end tests and would receive the agent's and dashboard's requests.
