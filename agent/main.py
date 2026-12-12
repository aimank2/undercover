"""The UnderCover Agent."""

import os

import httpx
from dotenv import load_dotenv
from langchain.agents import create_agent
from langchain_core.language_models import BaseChatModel
from langchain_core.messages import AIMessage, ToolMessage
from langchain_openai import ChatOpenAI
from pydantic import SecretStr

from agent.tools import build_tools
from agent.usage import Usage

load_dotenv(override=True)

BACKEND_URL = "http://127.0.0.1:8000"
OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1"
DEFAULT_MODEL = "openai/gpt-6-luna"
STEP_LIMIT = 30
# Enough backing off to sit out a per-minute rate limit.
MAX_RETRIES = 10
TITLES = {
    "get_claim": "Read the claim",
    "get_policy": "Read the policy",
    "get_claim_history": "Read the claim history",
    "record_decision": "Recorded the decision",
    "pay_claim": "Paid the claim",
}


def backend() -> httpx.Client:
    """Return a client for the UnderCover backend."""
    return httpx.Client(base_url=BACKEND_URL, timeout=10)


def model() -> ChatOpenAI:
    """Return the model named in MODEL_NAME, or GPT-6 Luna by default."""
    name = os.getenv("MODEL_NAME")
    return ChatOpenAI(
        model=name or DEFAULT_MODEL,
        base_url=OPENROUTER_BASE_URL,
        api_key=SecretStr(os.environ["OPENROUTER_API_KEY"]),
        reasoning_effort=None if name else "low",
        max_retries=MAX_RETRIES,
    )


def _add_step(
    client: httpx.Client, claim_id: str, kind: str, title: str, detail: str
) -> None:
    client.post(
        f"/api/claims/{claim_id}/steps",
        json={"kind": kind, "title": title, "detail": detail},
    ).raise_for_status()


def _work(
    client: httpx.Client,
    claim_id: str,
    thread_id: str,
    llm: BaseChatModel,
    usage: Usage,
) -> str:
    instructions = client.get("/api/instructions").raise_for_status().json()["text"]
    wording = client.get("/api/policy-wording").raise_for_status().json()["text"]
    agent = create_agent(
        llm,
        tools=build_tools(client, claim_id),
        system_prompt=f"{instructions}\n\n{wording}",
    )
    _add_step(client, claim_id, "start", "Started work", "")
    reply = ""
    for update in agent.stream(
        {"messages": [{"role": "user", "content": f"Work claim {claim_id}."}]},
        config={
            "configurable": {"thread_id": thread_id},
            "recursion_limit": STEP_LIMIT,
        },
        stream_mode="updates",
    ):
        for changes in update.values():
            for message in (changes or {}).get("messages", []):
                if isinstance(message, ToolMessage):
                    title = TITLES.get(message.name or "", "Used a tool")
                    detail = str(message.artifact or message.content)
                    _add_step(client, claim_id, "tool", title, detail)
                elif isinstance(message, AIMessage):
                    usage.add(message)
                    if message.text:
                        reply = str(message.text)
                        _add_step(client, claim_id, "reply", "Agent's note", reply)
    return reply


def run(claim_id: str, thread_id: str, llm: BaseChatModel | None = None) -> str:
    """Work one waiting claim and return the agent's final reply."""
    llm = llm or model()
    url = f"/api/claims/{claim_id}"
    with backend() as client:
        client.post(f"{url}/start", json={"thread_id": thread_id}).raise_for_status()
        usage = Usage()
        try:
            return _work(client, claim_id, thread_id, llm, usage)
        finally:
            if client.get(url).json()["status"] == "in_progress":
                client.post(f"{url}/release").raise_for_status()
            name = getattr(llm, "model_name", type(llm).__name__)
            run_record = {"claim_id": claim_id, "model": name} | usage.report()
            client.post("/api/runs", json=run_record).raise_for_status()
