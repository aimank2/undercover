import { cn } from "cn";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { Outcome, Status } from "./api";
import { money, outcomeNames, statusNames } from "./format";

const statusColors = {
  waiting: "neutral",
  in_progress: "blue",
  waiting_sign_off: "sand",
  decided: "sage",
} as const;

const outcomeColors: Record<Outcome, string> = {
  approve: "text-green-text",
  decline: "text-red-text",
  refer: "text-purple-text",
};

export function StatusBadge({ status }: Readonly<{ status: Status }>) {
  return <Badge variant={statusColors[status]}>{statusNames[status]}</Badge>;
}

export function OutcomeText({
  outcome,
  payout,
}: Readonly<{ outcome: Outcome; payout: number }>) {
  return (
    <span className={cn("font-bold whitespace-nowrap", outcomeColors[outcome])}>
      {outcomeNames[outcome]}
      {outcome === "approve" && <span> {money(payout)}</span>}
    </span>
  );
}

export function Panel({
  title,
  children,
}: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <Card className="mb-4" aria-label={title}>
      <h2>{title}</h2>
      {children}
    </Card>
  );
}

export function PageTitle({
  title,
  tagline,
}: Readonly<{ title: string; tagline: string }>) {
  return (
    <>
      <h1>{title}</h1>
      <p className="mb-4 text-xl text-muted-foreground">{tagline}</p>
    </>
  );
}

export function Alert({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <p role="alert" className="text-red-text">
      {children}
    </p>
  );
}

export function Details({
  entries,
}: Readonly<{ entries: [string, ReactNode][] }>) {
  return (
    <dl className="my-3 grid grid-cols-[max-content_minmax(0,1fr)] gap-x-4 gap-y-1">
      {entries.map(([term, value]) => (
        <div className="contents" key={term}>
          <dt className="text-muted-foreground">{term}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
