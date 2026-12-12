from backend import db
from backend.main import app


def test_health(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_queue_starts_waiting(client):
    claims = client.get("/api/claims").json()
    assert len(claims) == 25
    assert claims[0]["claim_id"] == "CLM-1001"
    assert {claim["status"] for claim in claims} == {"waiting"}


def test_claim_in_full(client):
    claim = client.get("/api/claims/CLM-1001").json()
    assert claim["items"]
    assert claim["documents"]
    assert claim["decision"] is None
    policy = client.get("/api/claims/CLM-1001/policy").json()
    assert policy["policy_id"] == "POL-2001"
    assert policy["plan_limits"]["per_item_limit"] == 300


def test_history_has_no_contact_details(client):
    history = client.get("/api/claims/CLM-1001/history").json()
    assert [claim["claim_id"] for claim in history] == ["CLM-0412"]
    assert "email" not in str(history)


def test_unknown_claim(client):
    for suffix in ["", "/policy", "/history"]:
        assert client.get(f"/api/claims/CLM-9999{suffix}").status_code == 404


def test_reference_text(client):
    assert len(client.get("/api/handlers").json()) == 3
    assert "Policy Wording" in client.get("/api/policy-wording").json()["text"]
    assert "UnderCover Agent" in client.get("/api/instructions").json()["text"]


def test_reset(client, monkeypatch):
    with db.connect() as connection:
        connection.execute("UPDATE claims SET status = 'decided'")
    db.init()
    assert client.get("/api/claims").json()[0]["status"] == "decided"
    monkeypatch.setenv("UNDERCOVER_RESET", "1")
    db.init()
    assert client.get("/api/claims").json()[0]["status"] == "waiting"


def test_every_operation_is_described_and_has_no_optional_inputs(client):
    schema = app.openapi()
    for path in schema["paths"].values():
        for operation in path.values():
            assert operation["operationId"]
            assert "\n" not in operation["description"]
            assert all(p["required"] for p in operation.get("parameters", []))
            if body := operation.get("requestBody"):
                assert body["required"]
                name = body["content"]["application/json"]["schema"]["$ref"]
                model = schema["components"]["schemas"][name.rsplit("/", 1)[1]]
                assert set(model["required"]) == set(model["properties"])


def test_an_older_database_gains_the_history_tables(client):
    with db.connect() as connection:
        connection.execute("DROP TABLE runs")
        connection.execute("UPDATE claims SET status = 'decided'")
    db.init()
    assert client.get("/api/runs").json() == []
    assert client.get("/api/claims").json()[0]["status"] == "decided"
