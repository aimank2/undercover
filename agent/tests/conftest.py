import pytest
from fastapi.testclient import TestClient
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain_core.messages import AIMessage

from agent import main
from backend.main import app


class StubModel(GenericFakeChatModel):
    """A chat model that gives scripted replies in place of a real model."""

    model_name: str = "stub/model"

    def bind_tools(self, tools, **kwargs):
        return self


@pytest.fixture
def client(tmp_path, monkeypatch):
    """A backend on its own database, which the agent also uses."""
    monkeypatch.setenv("UNDERCOVER_DB", str(tmp_path / "test.db"))
    monkeypatch.setattr(main, "backend", lambda: TestClient(app))
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def stub():
    """Build a stub model from tool calls, given as (name, args), and replies."""

    def build(*turns):
        messages = [
            AIMessage(content=turn)
            if isinstance(turn, str)
            else AIMessage(
                content="",
                tool_calls=[{"name": turn[0], "args": turn[1], "id": str(number)}],
            )
            for number, turn in enumerate(turns)
        ]
        return StubModel(messages=iter(messages))

    return build
