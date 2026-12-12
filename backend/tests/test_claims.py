import pytest

CLAIM = "/api/claims/CLM-1002"


def start(client):
    return client.post(f"{CLAIM}/start", json={"thread_id": "thread-1"})


def decide(client, decision="approve", payout=1200.0):
    body = {
        "decision": decision,
        "payout": payout,
        "section": "Section 5",
        "reason": "Because.",
    }
    return client.post(f"{CLAIM}/decision", json=body)


def pay(client, amount):
    return client.post(f"{CLAIM}/payment", json={"amount": amount})


def sign_off(client, handler_id="HND-01"):
    return client.post(f"{CLAIM}/sign-off", json={"handler_id": handler_id})


def test_start_once(client):
    assert start(client).json()["status"] == "in_progress"
    assert start(client).status_code == 409


def test_release(client):
    assert client.post(f"{CLAIM}/release").status_code == 409
    start(client)
    assert client.post(f"{CLAIM}/release").json()["status"] == "waiting"


def test_decision_needs_a_claim_in_progress(client):
    assert decide(client).status_code == 409
    start(client)
    assert decide(client).status_code == 200
    assert decide(client).status_code == 409


@pytest.mark.parametrize(
    ("decision", "payout"), [("approve", 0), ("decline", 10), ("refer", 10)]
)
def test_payout_must_match_decision(client, decision, payout):
    start(client)
    assert decide(client, decision, payout).status_code == 422


def test_over_the_limit_waits_for_sign_off(client):
    start(client)
    assert decide(client).json()["status"] == "waiting_sign_off"
    refused = pay(client, 1200)
    assert refused.status_code == 409
    assert "sign-off" in refused.json()["detail"]
    assert pay(client, 600).status_code == 409
    assert pay(client, 600).status_code == 409
    assert client.get(CLAIM).json()["payment"] is None

    signed = sign_off(client).json()
    assert signed["status"] == "decided"
    assert signed["payment"]["amount"] == 1200
    assert signed["sign_off"]["handler_name"] == "Dana Whitfield"
    assert signed["sign_off"]["signed_at"]
    assert pay(client, 1200).status_code == 409
    assert sign_off(client).status_code == 409


@pytest.mark.parametrize("payout", [420.0, 1000.0])
def test_up_to_the_limit_pays_without_sign_off(client, payout):
    start(client)
    assert decide(client, payout=payout).json()["status"] == "decided"
    assert sign_off(client).status_code == 409
    assert pay(client, payout - 1).status_code == 409
    assert pay(client, payout).json()["payment"]["amount"] == payout
    assert pay(client, payout).status_code == 409


def test_a_cent_over_the_limit_is_held(client):
    start(client)
    assert decide(client, payout=1000.01).json()["status"] == "waiting_sign_off"


@pytest.mark.parametrize("decision", ["decline", "refer"])
def test_only_approvals_are_paid(client, decision):
    assert pay(client, 100).status_code == 409
    start(client)
    assert decide(client, decision, 0).json()["status"] == "decided"
    assert pay(client, 100).status_code == 409


def test_unknown_handler(client):
    start(client)
    decide(client)
    assert sign_off(client, "HND-99").status_code == 409


def test_steps(client):
    for title in ["Read the claim", "Read the policy"]:
        step = {"kind": "tool", "title": title, "detail": ""}
        assert client.post(f"{CLAIM}/steps", json=step).status_code == 200
    titles = [step["title"] for step in client.get(f"{CLAIM}/steps").json()]
    assert titles == ["Read the claim", "Read the policy"]
    start(client)
    assert client.get(f"{CLAIM}/steps").json() == []


def test_queue_shows_the_outcome(client):
    start(client)
    decide(client, payout=420)
    queued = client.get("/api/claims").json()[1]
    assert (queued["decision"], queued["payout"]) == ("approve", 420)
