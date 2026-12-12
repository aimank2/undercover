"""Run the agent: every waiting claim in queue order, or the one named."""

import sys
from http import HTTPStatus
from uuid import uuid4

from agent import main


def outcome(claim: dict) -> str:
    """Describe where a claim ended up."""
    decision = claim["decision"]
    if not decision:
        return "no decision recorded, so it is back to waiting"
    text = decision["decision"]
    if text != "approve":
        return text
    paid = "paid" if claim["payment"] else "not paid"
    if claim["status"] == "waiting_sign_off":
        paid = "waiting for sign-off"
    return f"{text} ${decision['payout']:,.2f}, {paid}"


def cli(claim_ids: list[str]) -> None:
    with main.backend() as client:
        if not claim_ids:
            queue = client.get("/api/claims").raise_for_status().json()
            claim_ids = [c["claim_id"] for c in queue if c["status"] == "waiting"]
            if not claim_ids:
                print("No claims are waiting.")
        for claim_id in claim_ids:
            response = client.get(f"/api/claims/{claim_id}")
            if response.status_code == HTTPStatus.NOT_FOUND:
                print(response.json()["detail"])
                continue
            status = response.raise_for_status().json()["status"]
            if status != "waiting":
                print(f"{claim_id} is {status.replace('_', ' ')}, not waiting.")
                continue
            print(f"{claim_id}: working", flush=True)
            main.run(claim_id, str(uuid4()))
            claim = client.get(f"/api/claims/{claim_id}").raise_for_status().json()
            print(f"{claim_id}: {outcome(claim)}", flush=True)


if __name__ == "__main__":
    cli(sys.argv[1:])
