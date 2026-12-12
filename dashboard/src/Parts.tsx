import type { ReactNode } from "react";
import type { Outcome, Status } from "./api";
import { money, outcomeNames, statusNames } from "./format";

export function StatusBadge({ status }: Readonly<{ status: Status }>) {
  return <span className={`badge ${status}`}>{statusNames[status]}</span>;
}

export function OutcomeText({
  outcome,
  payout,
}: Readonly<{ outcome: Outcome; payout: number }>) {
  return (
    <span className={`outcome ${outcome}`}>
      {outcomeNames[outcome]}
      {outcome === "approve" && (
        <span className="number"> {money(payout)}</span>
      )}
    </span>
  );
}

export function Panel({
  title,
  children,
}: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <section className="panel" aria-label={title}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}
