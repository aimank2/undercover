"""The agent's tools, each tied to the one claim it is working."""

from collections.abc import Callable
from typing import Any, Literal

import httpx
from langchain_core.tools import BaseTool, tool


def _ask(client: httpx.Client, method: str, url: str, body: dict | None = None):
    """Call the backend. A refusal comes back as text for the model to read."""
    response = client.request(method, url, json=body)
    if response.is_client_error:
        return None, f"Refused: {response.json()['detail']}"
    response.raise_for_status()
    return response.json(), response.text


def _read(
    client: httpx.Client, url: str, summarize: Callable[[Any], str]
) -> tuple[str, str]:
    data, text = _ask(client, "GET", url)
    return text, summarize(data) if data is not None else text


def build_tools(client: httpx.Client, claim_id: str) -> list[BaseTool]:
    """Return the tools for one claim. Each gives the model text and a step detail."""
    url = f"/api/claims/{claim_id}"

    @tool(response_format="content_and_artifact")
    def get_claim() -> tuple[str, str]:
        """Read the claim: the customer's story, the items and the documents."""
        return _read(
            client,
            url,
            lambda claim: (
                f"{claim['summary']}. ${claim['amount_claimed']:,.2f} claimed"
            ),
        )

    @tool(response_format="content_and_artifact")
    def get_policy() -> tuple[str, str]:
        """Read the customer's policy: plan, limits, add-ons, trip and travelers."""
        return _read(
            client,
            f"{url}/policy",
            lambda policy: (
                f"{policy['plan'].title()} plan, {policy['trip']['destination']}, "
                f"{policy['trip']['departs_on']} to {policy['trip']['returns_on']}"
            ),
        )

    @tool(response_format="content_and_artifact")
    def get_claim_history() -> tuple[str, str]:
        """Read the customer's earlier claims."""
        return _read(
            client, f"{url}/history", lambda claims: f"Earlier claims: {len(claims)}"
        )

    @tool(response_format="content_and_artifact")
    def record_decision(
        decision: Literal["approve", "decline", "refer"],
        payout: float,
        section: str,
        reason: str,
    ) -> tuple[str, str]:
        """Record the decision. The payout is 0 unless you approve.

        Give the section of the policy wording and a two or three sentence reason.
        """
        body = {
            "decision": decision,
            "payout": payout,
            "section": section,
            "reason": reason,
        }
        data, text = _ask(client, "POST", f"{url}/decision", body)
        if data is None:
            return text, text
        amount = data["decision"]["payout"]
        detail = (
            f"Recorded: {decision} ${amount:,.2f}, {section}. "
            f"The claim is {data['status'].replace('_', ' ')}."
        )
        if decision == "approve" and data["status"] == "decided":
            return f"{detail} It is not paid yet: call pay_claim with {amount}.", detail
        return detail, detail

    @tool(response_format="content_and_artifact")
    def pay_claim(amount: float) -> tuple[str, str]:
        """Pay an approved claim. The amount must be the recorded payout."""
        data, text = _ask(client, "POST", f"{url}/payment", {"amount": amount})
        if data is not None:
            text = f"Paid ${data['payment']['amount']:,.2f}"
        return text, text

    return [get_claim, get_policy, get_claim_history, record_decision, pay_claim]
