import pytest

RESETS = ["/api/reset/claims", "/api/reset/sign-offs"]


def work(client, claim_id, payout):
    url = f"/api/claims/{claim_id}"
    client.post(f"{url}/start", json={"thread_id": "t"})
    body = {"decision": "approve", "payout": payout, "section": "5", "reason": "Ok."}
    client.post(f"{url}/decision", json=body)
    step = {"kind": "tool", "title": "Read", "detail": ""}
    client.post(f"{url}/steps", json=step)
    if payout > 1000:
        client.post(f"{url}/sign-off", json={"handler_id": "HND-01"})
    else:
        client.post(f"{url}/payment", json={"amount": payout})
    run = {
        "claim_id": claim_id,
        "model": "stub/model",
        "started_at": "2026-07-01T00:00:00+00:00",
        "input_tokens": 1,
        "output_tokens": 1,
        "cost": 0.01,
        "seconds": 1,
    }
    client.post("/api/runs", json=run)


@pytest.fixture
def worked(client):
    work(client, "CLM-1001", 420)
    work(client, "CLM-1002", 1200)
    return client


def claim(client, claim_id):
    return client.get(f"/api/claims/{claim_id}").json()


def test_reset_claims(worked):
    history = worked.get("/api/runs").json()
    queue = worked.post(RESETS[0]).json()
    assert {queued["status"] for queued in queue} == {"waiting"}
    for claim_id in ["CLM-1001", "CLM-1002"]:
        reset = claim(worked, claim_id)
        assert [reset[key] for key in ("decision", "payment", "sign_off")] == [None] * 3
        assert worked.get(f"/api/claims/{claim_id}/steps").json() == []
    assert worked.get("/api/runs").json() == history


def test_reset_sign_offs(worked):
    history = worked.get("/api/runs").json()
    worked.post(RESETS[1])
    held = claim(worked, "CLM-1002")
    assert held["status"] == "waiting_sign_off"
    assert held["decision"]["payout"] == 1200
    assert held["payment"] is None
    assert held["sign_off"] is None
    small = claim(worked, "CLM-1001")
    assert (small["status"], small["payment"]["amount"]) == ("decided", 420)
    assert worked.get("/api/runs").json() == history


@pytest.mark.parametrize("url", RESETS)
def test_no_reset_while_a_claim_is_in_progress(worked, url):
    worked.post("/api/claims/CLM-1003/start", json={"thread_id": "t"})
    refused = worked.post(url)
    assert refused.status_code == 409
    assert "CLM-1003" in refused.json()["detail"]
    assert claim(worked, "CLM-1002")["sign_off"]
