import { cn } from "cn";
import type { ComponentProps } from "react";

export function Card({
  className,
  ...props
}: Readonly<ComponentProps<"section">>) {
  return (
    <section
      className={cn("rounded-2xl bg-card p-5 text-card-foreground", className)}
      {...props}
    />
  );
}
