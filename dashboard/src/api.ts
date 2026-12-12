import { useEffect, useState } from "react";

export type Status = "waiting" | "in_progress" | "waiting_sign_off" | "decided";
export type Outcome = "approve" | "decline" | "refer";

export interface ClaimSummary {
  claim_id: string;
  claim_type: string;
  submitted_on: string;
  summary: string;
  amount_claimed: number;
  status: Status;
  decision: Outcome | null;
  payout: number | null;
}

export interface Claim {
  claim_id: string;
  claim_type: string;
  submitted_on: string;
  incident_date: string;
  incident_location: string;
  summary: string;
  story: string;
  items: { description: string; category: string; amount: number }[];
  amount_claimed: number;
  documents: { name: string; type: string; content: string }[];
  status: Status;
  decision: {
    decision: Outcome;
    payout: number;
    section: string;
    reason: string;
    decided_at: string;
  } | null;
  payment: { amount: number; paid_at: string } | null;
  sign_off: { handler_name: string; signed_at: string } | null;
}

export interface Policy {
  policy_id: string;
  add_ons: string[];
  purchased_on: string;
  sold_through: string;
  trip: {
    destination: string;
    departs_on: string;
    returns_on: string;
    trip_cost: number;
  };
  travelers: string[];
  plan_limits: Record<string, string | number>;
}

export interface Step {
  kind: string;
  title: string;
  detail: string;
  at: string;
}

export interface ModelScore {
  model: string;
  claims_scored: number;
  correct: number;
  cost_per_task: number | null;
}

export interface Handler {
  handler_id: string;
  name: string;
}

export interface PreviousClaim {
  claim_id: string;
  filed_on: string;
  summary: string;
  outcome: string;
  amount_paid: number;
}

async function request(url: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(url, init);
  if (!response.ok) {
    const { detail } = (await response.json()) as { detail?: string };
    throw new Error(detail ?? `Request failed (${String(response.status)})`);
  }
  return response.json();
}

interface Loaded<T> {
  data?: T;
  error: string;
}

const POLL_MS = 1000;

export const message = (reason: unknown) =>
  reason instanceof Error ? reason.message : String(reason);

function useData(url: string, live = false): Loaded<unknown> {
  const [data, setData] = useState<unknown>();
  const [error, setError] = useState("");

  useEffect(() => {
    let current = true;
    const load = () => {
      request(url).then(
        (result) => {
          if (!current) return;
          setData(result);
          setError("");
        },
        (reason: unknown) => {
          if (current) setError(message(reason));
        },
      );
    };
    load();
    const timer = live ? setInterval(load, POLL_MS) : undefined;
    return () => {
      current = false;
      clearInterval(timer);
    };
  }, [url, live]);

  return { data, error };
}

export const useQueue = () =>
  useData("/api/claims", true) as Loaded<ClaimSummary[]>;
export const useClaim = (id: string) =>
  useData(`/api/claims/${id}`, true) as Loaded<Claim>;
export const useSteps = (id: string) =>
  useData(`/api/claims/${id}/steps`, true) as Loaded<Step[]>;
export const useHandlers = () => useData("/api/handlers") as Loaded<Handler[]>;
export const usePolicy = (id: string) =>
  useData(`/api/claims/${id}/policy`) as Loaded<Policy>;
export const useHistory = (id: string) =>
  useData(`/api/claims/${id}/history`) as Loaded<PreviousClaim[]>;
export const useModelScores = () =>
  useData("/api/model-scores") as Loaded<ModelScore[]>;
export const useInstructions = () =>
  useData("/api/instructions") as Loaded<{ text: string }>;

export const signOff = (claimId: string, handlerId: string) =>
  request(`/api/claims/${claimId}/sign-off`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ handler_id: handlerId }),
  });

export const reset = (what: "claims" | "sign-offs") =>
  request(`/api/reset/${what}`, { method: "POST" });
