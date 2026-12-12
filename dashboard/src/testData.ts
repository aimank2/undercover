import { vi } from "vitest";

export const claim = {
  claim_id: "CLM-1001",
  claim_type: "trip_delay",
  submitted_on: "2026-06-24",
  incident_date: "2026-06-18",
  incident_location: "Rome, Italy",
  summary: "Flight home canceled",
  story: "My flight home was canceled.",
  items: [{ description: "Hotel", category: "accommodation", amount: 245 }],
  amount_claimed: 245,
  documents: [
    { name: "Hotel receipt", type: "receipt", content: "One night." },
  ],
  status: "waiting",
  decision: null,
  payment: null,
  sign_off: null,
};

const responses: Record<string, unknown> = {
  "/api/claims": [
    { ...claim, decision: null, payout: null },
    {
      ...claim,
      claim_id: "CLM-1002",
      status: "waiting_sign_off",
      decision: "approve",
      payout: 1200,
    },
  ],
  "/api/claims/CLM-1001": claim,
  "/api/claims/CLM-1001/policy": {
    policy_id: "POL-2001",
    add_ons: [],
    purchased_on: "2026-04-22",
    sold_through: "Meridian Air checkout",
    trip: {
      destination: "Rome, Italy",
      departs_on: "2026-06-10",
      returns_on: "2026-06-18",
      trip_cost: 3100,
    },
    travelers: ["Maya Patel"],
    plan_limits: {
      plan: "premium",
      name: "UnderCover Premium",
      trip_delay_waiting_hours: 6,
      deductible: 50,
    },
  },
  "/api/handlers": [{ handler_id: "HND-01", name: "Dana Whitfield" }],
  "/api/claims/CLM-1001/steps": [],
  "/api/claims/CLM-1001/history": [
    {
      claim_id: "CLM-0412",
      filed_on: "2024-08-19",
      summary: "Delayed bag",
      outcome: "approved",
      amount_paid: 140,
    },
  ],
  "/api/instructions": {
    text: "# Agent\n\nYou work claims.\n\n## How to work a claim\n\n1. Read the claim.",
  },
};

/** Answer the dashboard's requests from the sample data. */
export function serve(changes: Record<string, unknown> = {}, base = responses) {
  const data = { ...base, ...changes };
  const fetch = vi.fn((url: string) =>
    Promise.resolve(
      url in data
        ? new Response(JSON.stringify(data[url]))
        : new Response("{}", { status: 404 }),
    ),
  );
  vi.stubGlobal("fetch", fetch);
  return fetch;
}
