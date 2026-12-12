# The claims pilot

From the head of claims operations at UnderCover Travel Insurance.

## How claims work today

UnderCover sells travel insurance on three plans: Economy, Premium and First. Our three claims handlers work through a queue of claims by hand. For each claim, a handler reads the customer's story and documents and checks them against the policy and our policy wording. Then they approve the claim with a payout, decline it or refer it. A claim is referred when it needs someone's judgment or more information, as the claims manual explains.

## The pilot

We want an AI agent, the UnderCover Agent, to work the queue the way a handler does. For each claim it should:

- read the claim, the customer's policy and claim history, and the policy wording
- approve, decline or refer the claim
- work out the payout when it approves
- explain the decision in two or three sentences, along with the relevant section of the policy

Our goal is to handle claims straight through, as accurately as our handlers do.

## What the team needs to see

- The queue, with where each claim stands: waiting, in progress, waiting for sign-off or decided.
- Each claim in full, with the agent's decision and its reasons.
- What the agent is doing on a claim while it works, step by step.
- The agent's instructions, read only.

## Rules

- A payout over $1,000 needs a handler's sign-off. The agent can approve such a claim, but the payment waits until a handler signs off. The system must block the payment until then, even if the agent tries to pay.
- Decisions follow the policy wording.
- Our handlers' own decisions on these claims are in `data/evals/`. We use them to check the agent's work. The agent must never see them.
- Amounts are in US dollars.

## Our records

Everything is in `data/`, described in `data/README.md`: the claims queue, the policies, the customers, the plans, the handlers, the policy wording and the claims manual. The held-out claims in `data/evals/` are for checking the agent later and stay out of the queue.

## Not for now

- The claims manual. For the pilot, the agent works from the policy wording alone.
- No sign-in. Everyone who uses the screens sees everything.
- No real payments.
- No messages to customers.
## Next: comparing models

The pilot is built. We reach models through OpenRouter, and they behave differently on the same claims, so before we choose one we want to compare them on our own queue.

### Run history

- Keep a record of every run of the agent on a claim: the model, when it ran, the decision, the payout, the tokens used, the cost that OpenRouter reports and the time taken.
- Resetting the queue never removes this history.

### Resetting for another test

Two buttons in the dashboard, each asking for confirmation first:

- **Reset all claims**: every claim goes back to waiting. Its decision, payment, sign-off and steps are cleared.
- **Reset all sign-offs**: every signed-off claim goes back to waiting for sign-off, and its payment is undone. The decisions stay.

Neither works while the agent is working a claim. Payments are not real, so undoing them is safe. The agent cannot reset anything.

### Intelligence vs. cost per task

A chart in the dashboard with one point for each model we have run, in the style of `docs/reference/intelligence-vs-cost.png`, drawn to `docs/BRAND.md`. Take the layout from the reference and none of its numbers.

- **Intelligence** (up the side): the share of claims where the model's decision and payout both match our handlers'.
- **Cost per task** (along the bottom, log scale): the average cost of working one claim. Models that cost nothing sit at the left edge, marked "Free".
- Each point is labeled with its model and colored by provider, with a legend.
- A dotted line joins the best models: those that no other model beats on both cost and accuracy.
- The top left area, more accurate and cheaper, is shaded.
- A table under the chart shows the same figures, with the number of claims each score covers.

Scoring is a separate command that compares the run history with the handlers' decisions in `data/evals/` and saves only the scores. The agent still never sees those decisions, and the dashboard shows totals, not the answers.
