"""What one run of the agent used."""

from dataclasses import dataclass, field
from datetime import UTC, datetime
from time import monotonic

from langchain_core.messages import AIMessage


@dataclass
class Usage:
    started_at: str = field(
        default_factory=lambda: datetime.now(UTC).isoformat(timespec="seconds")
    )
    clock: float = field(default_factory=monotonic)
    input_tokens: int = 0
    output_tokens: int = 0
    costs: list[float | None] = field(default_factory=list)

    def add(self, reply: AIMessage) -> None:
        if tokens := reply.usage_metadata:
            self.input_tokens += tokens["input_tokens"]
            self.output_tokens += tokens["output_tokens"]
        reported = reply.response_metadata.get("token_usage") or {}
        self.costs.append(reported.get("cost"))

    def cost(self) -> float | None:
        """Total the reported costs. Unknown if any reply came without one."""
        known = [cost for cost in self.costs if cost is not None]
        return sum(known) if known and len(known) == len(self.costs) else None

    def report(self) -> dict:
        return {
            "started_at": self.started_at,
            "input_tokens": self.input_tokens,
            "output_tokens": self.output_tokens,
            "cost": self.cost(),
            "seconds": round(monotonic() - self.clock, 1),
        }
