import pytest
from langchain_core.messages import AIMessage

from agent import main
from agent.__main__ import cli
from agent.tests.conftest import StubModel
from agent.tools import build_tools


def approve(payout):
    args = {
        "decision": "approve",
        "payout": payout,
        "section": "Section 3",
        "reason": "Covered.",
    }
    return ("record_decision", args)


def claim(client, claim_id="CLM-1001"):
    return client.get(f"/api/claims/{claim_id}").json()


def steps(client, claim_id="CLM-1001"):
    return client.get(f"/api/claims/{claim_id}/steps").json()


def test_run_decides_pays_and_saves_steps(client, stub):
    llm = stub(
        ("get_claim", {}),
        ("get_policy", {}),
        ("get_claim_history", {}),
        approve(420),
        ("pay_claim", {"amount": 420}),
        "Done.",
    )
    assert main.run("CLM-1001", "thread-1", llm) == "Done."
    worked = claim(client)
    assert worked["status"] == "decided"
    assert worked["payment"]["amount"] == 420
    assert worked["thread_id"] == "thread-1"
    saved = steps(client)
    assert [step["title"] for step in saved] == [
        "Started work",
        "Read the claim",
        "Read the policy",
        "Read the claim history",
        "Recorded the decision",
        "Paid the claim",
        "Agent's note",
    ]
    assert saved[2]["detail"].startswith("Premium plan, Rome, Italy")
    assert saved[3]["detail"] == "Earlier claims: 1"


def test_payment_over_the_limit_is_refused(client, stub):
    llm = stub(approve(1200), ("pay_claim", {"amount": 1200}), "Held.")
    main.run("CLM-1001", "thread-1", llm)
    assert claim(client)["status"] == "waiting_sign_off"
    assert claim(client)["payment"] is None
    assert "needs a handler's sign-off" in steps(client)[2]["detail"]


def test_refused_decision_can_be_corrected(client, stub):
    llm = stub(approve(0), approve(420), "Done.")
    main.run("CLM-1001", "thread-1", llm)
    assert steps(client)[1]["detail"].startswith("Refused:")
    assert claim(client)["decision"]["payout"] == 420


def test_no_decision_releases_the_claim(client, stub):
    main.run("CLM-1001", "thread-1", stub("I am not sure."))
    assert claim(client)["status"] == "waiting"


def test_failure_releases_the_claim(client, stub):
    with pytest.raises(RuntimeError):
        main.run("CLM-1001", "thread-1", stub(("get_claim", {})))
    assert claim(client)["status"] == "waiting"


def test_cli_works_waiting_claims_in_order(client, stub, monkeypatch, capsys):
    client.post("/api/claims/CLM-1002/start", json={"thread_id": "other"})
    llm = stub(*["Not sure."] * 24)
    monkeypatch.setattr(main, "model", lambda: llm)
    cli([])
    worked = [
        line.split(":")[0]
        for line in capsys.readouterr().out.splitlines()
        if line.endswith("working")
    ]
    assert len(worked) == 24
    assert worked[:2] == ["CLM-1001", "CLM-1003"]


def test_cli_one_claim(client, stub, monkeypatch, capsys):
    llm = stub(approve(1200), "Held.")
    monkeypatch.setattr(main, "model", lambda: llm)
    cli(["CLM-1001"])
    assert "approve $1,200.00, waiting for sign-off" in capsys.readouterr().out
    before = claim(client)
    cli(["CLM-1001"])
    cli(["CLM-9999"])
    out = capsys.readouterr().out
    assert "CLM-1001 is waiting sign off, not waiting." in out
    assert "No claim CLM-9999" in out
    assert claim(client) == before


def test_cli_with_nothing_waiting(client, capsys, monkeypatch):
    monkeypatch.setattr(main, "model", lambda: pytest.fail("no model needed"))
    for queued in client.get("/api/claims").json():
        url = f"/api/claims/{queued['claim_id']}"
        client.post(f"{url}/start", json={"thread_id": "other"})
    cli([])
    assert "No claims are waiting." in capsys.readouterr().out


def test_model_name(monkeypatch):
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-key")
    monkeypatch.delenv("MODEL_NAME", raising=False)
    assert main.model().model_name == "openai/gpt-6-luna"
    monkeypatch.setenv("MODEL_NAME", "openrouter/free")
    assert main.model().model_name == "openrouter/free"


def test_an_approval_reminds_the_model_to_pay(client):
    client.post("/api/claims/CLM-1001/start", json={"thread_id": "t"})
    tools = {t.name: t for t in build_tools(main.backend(), "CLM-1001")}
    reply = tools["record_decision"].invoke(approve(420)[1])
    assert "call pay_claim with 420" in reply


def priced(content, cost, tool_calls=()):
    return AIMessage(
        content=content,
        tool_calls=list(tool_calls),
        usage_metadata={"input_tokens": 100, "output_tokens": 10, "total_tokens": 110},
        response_metadata={"token_usage": {"cost": cost} if cost is not None else {}},
    )


def decide_call():
    name, args = approve(420)
    return [{"name": name, "args": args, "id": "1"}]


@pytest.mark.parametrize(("second", "total"), [(0.002, 0.003), (None, None)])
def test_a_run_is_saved_with_tokens_and_cost(client, second, total):
    replies = [priced("", 0.001, decide_call()), priced("Done.", second)]
    main.run("CLM-1001", "t", StubModel(messages=iter(replies)))
    [saved] = client.get("/api/runs").json()
    assert saved["model"] == "stub/model"
    assert (saved["input_tokens"], saved["output_tokens"]) == (200, 20)
    assert saved["cost"] == (pytest.approx(total) if total else None)
    assert (saved["decision"], saved["payout"]) == ("approve", 420)
    assert saved["seconds"] >= 0


def test_a_failed_run_is_saved_without_a_decision(client, stub):
    with pytest.raises(RuntimeError):
        main.run("CLM-1001", "t", stub(("get_claim", {})))
    [saved] = client.get("/api/runs").json()
    assert saved["decision"] is None
