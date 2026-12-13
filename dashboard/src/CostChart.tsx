import {
  CartesianGrid,
  LabelList,
  ReferenceArea,
  Scatter,
  ScatterChart,
  XAxis,
  YAxis,
} from "recharts";
import { ChartContainer } from "@/components/ui/chart";
import type { ModelScore } from "./api";
import { cost, frontier, layout } from "./scores";

const MUTED = { fill: "var(--muted-foreground)" };

export function CostChart({ scores }: Readonly<{ scores: ModelScore[] }>) {
  const { points, providers, free, domain, ticks } = layout(scores);
  const [low, high] = domain;

  return (
    <>
      <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1" aria-label="Legend">
        <li>Shaded: more accurate and cheaper</li>
        <li>Dotted line: best models</li>
        {providers.map((provider) => (
          <li className="flex items-center gap-1.5" key={provider.name}>
            <span
              className="size-2.5 rounded-full"
              style={{ background: provider.color }}
            />
            {provider.name}
          </li>
        ))}
      </ul>
      <ChartContainer role="img" aria-label="Intelligence vs. cost per task">
        <ScatterChart margin={{ top: 16, right: 90, bottom: 24, left: 8 }}>
          <CartesianGrid vertical={false} stroke="var(--muted)" />
          <ReferenceArea
            x1={low}
            x2={Math.sqrt(low * high)}
            y1={50}
            y2={100}
            fill="var(--sage)"
            fillOpacity={0.2}
          />
          <XAxis
            type="number"
            dataKey="x"
            scale="log"
            domain={domain}
            ticks={ticks}
            tickFormatter={(value: number) =>
              value === free ? "Free" : cost(value)
            }
            allowDataOverflow
            tick={MUTED}
            label={{ value: "Cost per task", position: "bottom", ...MUTED }}
          />
          <YAxis
            type="number"
            dataKey="y"
            domain={[0, 100]}
            unit="%"
            tick={MUTED}
            label={{
              value: "Intelligence",
              angle: -90,
              position: "insideLeft",
              ...MUTED,
            }}
          />
          <Scatter
            data={frontier(points)}
            line={{ stroke: "var(--muted-foreground)", strokeDasharray: "2 5" }}
            shape={() => <g />}
            isAnimationActive={false}
          />
          {providers.map((provider) => (
            <Scatter
              key={provider.name}
              data={points.filter((point) => point.provider === provider.name)}
              fill={provider.color}
              isAnimationActive={false}
            >
              <LabelList
                dataKey="name"
                position="top"
                fill="var(--foreground)"
              />
            </Scatter>
          ))}
        </ScatterChart>
      </ChartContainer>
    </>
  );
}
