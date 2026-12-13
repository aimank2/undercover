import { cn } from "cn";
import type { ComponentProps } from "react";
import { ResponsiveContainer } from "recharts";

/** Sizes a Recharts chart to its space. */
export function ChartContainer({
  className,
  children,
  ...props
}: Readonly<
  ComponentProps<"div"> & {
    children: ComponentProps<typeof ResponsiveContainer>["children"];
  }
>) {
  return (
    <div
      className={cn(
        "h-105 text-xs [&_.recharts-surface]:outline-hidden",
        className,
      )}
      {...props}
    >
      <ResponsiveContainer initialDimension={{ width: 800, height: 420 }}>
        {children}
      </ResponsiveContainer>
    </div>
  );
}
