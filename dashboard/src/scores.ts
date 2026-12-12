import type { ModelScore } from "./api";

export const CLAIMS = 25;

const COLORS = [
  "var(--primary)",
  "var(--sage)",
  "var(--sand)",
  "var(--mauve)",
  "var(--brick)",
];

export interface Point {
  model: string;
  name: string;
  provider: string;
  x: number;
  y: number;
}

export const accuracy = (score: ModelScore) =>
  Math.round((100 * score.correct) / score.claims_scored);

export function cost(value: number | null) {
  if (value === null) return "Unknown";
  if (value === 0) return "Free";
  return `$${value.toLocaleString("en-US", { maximumSignificantDigits: 2 })}`;
}

/** Points no other model beats on both cost and accuracy, cheapest first. */
export function frontier(points: Point[]) {
  return points
    .filter(
      (point) =>
        !points.some(
          (other) =>
            other.x <= point.x &&
            other.y >= point.y &&
            (other.x < point.x || other.y > point.y),
        ),
    )
    .sort((a, b) => a.x - b.x);
}

/** The 1, 2 and 5 steps of each power of ten between two costs. */
function steps(low: number, high: number) {
  const ticks: number[] = [];
  for (let power = -7; power <= 2; power++)
    for (const step of [1, 2, 5]) {
      const tick = Number((step * 10 ** power).toPrecision(1));
      if (tick >= low && tick <= high) ticks.push(tick);
    }
  return ticks;
}

/** Lay the scores out on a log cost axis. Free models sit at its left edge. */
export function layout(scores: ModelScore[]) {
  const known = scores.filter((score) => score.cost_per_task !== null);
  const paid = known.map((score) => score.cost_per_task ?? 0).filter(Boolean);
  const cheapest = paid.length ? Math.min(...paid) : 0.001;
  const free = cheapest / 4;
  const low = free / 1.3;
  const high = (paid.length ? Math.max(...paid) : cheapest) * 2;
  const points: Point[] = known.map((score) => {
    const partial =
      score.claims_scored < CLAIMS
        ? ` (${String(score.claims_scored)}\u00a0of\u00a0${String(CLAIMS)})`
        : "";
    return {
      model: score.model,
      name: `${score.model}${partial}`,
      provider: score.model.split("/")[0] ?? score.model,
      x: score.cost_per_task === 0 ? free : (score.cost_per_task ?? 0),
      y: accuracy(score),
    };
  });
  const providers = [...new Set(points.map((point) => point.provider))].map(
    (name, index) => ({
      name,
      color: COLORS[index] ?? "var(--muted-foreground)",
    }),
  );
  const hasFree = known.some((score) => score.cost_per_task === 0);

  return {
    points,
    providers,
    free: hasFree ? free : null,
    domain: [low, high] as [number, number],
    ticks: [...(hasFree ? [free] : []), ...steps(free * 1.5, high)],
  };
}
