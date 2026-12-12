import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { App } from "./App";
import { claim, serve } from "./testData";

beforeEach(() => {
  // jsdom lacks these, which the select uses.
  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.hasPointerCapture = vi.fn(() => false);
  window.location.hash = "";
});

/** Pick a handler in the shadcn select, which opens from the keyboard. */
async function choose(name: string) {
  fireEvent.keyDown(await screen.findByRole("combobox", { name: "Handler" }), {
    key: "ArrowDown",
  });
  fireEvent.click(await screen.findByRole("option", { name }));
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("lists the queue with where each claim stands", async () => {
  serve();
  render(<App />);
  expect(await screen.findByText("CLM-1001")).toBeDefined();
  expect(screen.getByText("Waiting")).toBeDefined();
  expect(screen.getByText("Waiting for sign-off")).toBeDefined();
  expect(screen.getByText("$1,200.00")).toBeDefined();
});

it("shows a claim in full", async () => {
  serve();
  window.location.hash = "#/claims/CLM-1001";
  render(<App />);
  expect(await screen.findByText(claim.story)).toBeDefined();
  expect(await screen.findByText("UnderCover Premium")).toBeDefined();
  expect(await screen.findByText("Delayed bag")).toBeDefined();
  expect(screen.getByText("Hotel receipt")).toBeDefined();
  expect(screen.getByText("No decision yet")).toBeDefined();
});

it("shows the decision and payment", async () => {
  serve({
    "/api/claims/CLM-1001": {
      ...claim,
      status: "decided",
      decision: {
        decision: "approve",
        payout: 420,
        section: "Section 3. Trip Delay",
        reason: "The delay was long enough.",
        decided_at: "2026-07-01T10:00:00+00:00",
      },
      payment: { amount: 420, paid_at: "2026-07-01T10:00:00+00:00" },
    },
  });
  window.location.hash = "#/claims/CLM-1001";
  render(<App />);
  expect(await screen.findByText("The delay was long enough.")).toBeDefined();
  expect(screen.getByText("Section 3. Trip Delay")).toBeDefined();
  expect(screen.queryByText("Not paid")).toBeNull();
});

it("shows the instructions with no way to edit them", async () => {
  serve();
  window.location.hash = "#/instructions";
  render(<App />);
  expect(await screen.findByText("How to work a claim")).toBeDefined();
  expect(screen.getByText("Read the claim.")).toBeDefined();
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(screen.queryByRole("button")).toBeNull();
});

it("says when a request fails", async () => {
  serve({}, {});
  window.location.hash = "#/claims/CLM-9999";
  render(<App />);
  expect(await screen.findByRole("alert")).toBeDefined();
});

it("signs off a held payment as the chosen handler", async () => {
  const fetch = serve({
    "/api/claims/CLM-1001": {
      ...claim,
      status: "waiting_sign_off",
      decision: {
        decision: "approve",
        payout: 1200,
        section: "Section 3",
        reason: "Covered.",
        decided_at: "2026-07-01T10:00:00+00:00",
      },
    },
    "/api/claims/CLM-1001/sign-off": {},
  });
  window.location.hash = "#/claims/CLM-1001";
  render(<App />);
  const button = await screen.findByRole("button", {
    name: "Sign off and pay",
  });
  expect(button).toHaveProperty("disabled", true);
  await choose("Dana Whitfield");
  fireEvent.click(button);
  expect(fetch).toHaveBeenCalledWith(
    "/api/claims/CLM-1001/sign-off",
    expect.objectContaining({ body: '{"handler_id":"HND-01"}' }),
  );
});

it("says when a sign-off is refused", async () => {
  serve({
    "/api/claims/CLM-1001": { ...claim, status: "waiting_sign_off" },
  });
  window.location.hash = "#/claims/CLM-1001";
  render(<App />);
  await choose("Dana Whitfield");
  fireEvent.click(screen.getByRole("button", { name: "Sign off and pay" }));
  expect(await screen.findByRole("alert")).toBeDefined();
});

it("adds new steps to an open claim", async () => {
  const step = (title: string) => ({
    kind: "tool",
    title,
    detail: "",
    at: "2026-07-01T10:00:00+00:00",
  });
  serve({ "/api/claims/CLM-1001/steps": [step("Read the claim")] });
  window.location.hash = "#/claims/CLM-1001";
  render(<App />);
  expect(await screen.findByText("Read the claim")).toBeDefined();
  serve({ "/api/claims/CLM-1001/steps": [step("Read the policy")] });
  expect(
    await screen.findByText("Read the policy", {}, { timeout: 2500 }),
  ).toBeDefined();
});

function press(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}

it.each([
  ["Reset all claims", "/api/reset/claims"],
  ["Reset all sign-offs", "/api/reset/sign-offs"],
])("asks before it does: %s", async (name, url) => {
  const fetch = serve({ [url]: [] });
  render(<App />);
  await screen.findByText("CLM-1001");
  press(name);
  press("Cancel");
  expect(fetch).not.toHaveBeenCalledWith(url, expect.anything());
  press(name);
  press(name);
  expect(fetch).toHaveBeenCalledWith(url, { method: "POST" });
});

it("says why a reset is refused", async () => {
  serve();
  render(<App />);
  await screen.findByText("CLM-1001");
  press("Reset all claims");
  press("Reset all claims");
  expect(await screen.findByRole("alert")).toBeDefined();
});
