import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { App } from "./App";
import { cost, frontier, layout } from "./scores";
import { serve } from "./testData";

const score = (
  model: string,
  correct: number,
  price: number | null,
  n = 25,
) => ({
  model,
  correct,
  cost_per_task: price,
  claims_scored: n,
});

const scores = [
  score("openai/best", 20, 0.01),
  score("openai/worse", 15, 0.02),
  score("openrouter/free", 6, 0, 8),
  score("other/unknown", 10, null),
];

beforeEach(() => {
  window.location.hash = "#/models";
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("puts free models at the left edge and marks partial runs", () => {
  const chart = layout(scores);
  const free = chart.points.find((point) => point.model === "openrouter/free");
  expect(free?.x).toBe(chart.free);
  expect(free?.x).toBeLessThan(0.01);
  expect(free?.name).toBe("openrouter/free (8\u00a0of\u00a025)");
  expect(chart.points).toHaveLength(3);
  expect(chart.providers.map((provider) => provider.name)).toEqual([
    "openai",
    "openrouter",
  ]);
});

it("joins only the models nothing beats on both", () => {
  const best = frontier(layout(scores).points).map((point) => point.model);
  expect(best).toEqual(["openrouter/free", "openai/best"]);
});

it("formats costs", () => {
  expect([cost(null), cost(0), cost(0.001234)]).toEqual([
    "Unknown",
    "Free",
    "$0.0012",
  ]);
});

it("shows the chart and a table of the same figures", async () => {
  serve({ "/api/model-scores": scores });
  render(<App />);
  expect(await screen.findByRole("img")).toBeDefined();
  expect(screen.getByText("80%")).toBeDefined();
  expect(screen.getByText("Unknown")).toBeDefined();
  expect(screen.getByText("8 of 25")).toBeDefined();
});

it("says how to make the scores", async () => {
  serve({ "/api/model-scores": [] });
  render(<App />);
  expect(await screen.findByText(/uv run -m backend.score/)).toBeDefined();
});
