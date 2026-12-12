import { useHistory, usePolicy } from "./api";
import { date, label, money } from "./format";
import { Panel } from "./Parts";

function limit(name: string, value: number) {
  return name.endsWith("hours") ? `${String(value)} hours` : money(value);
}

export function PolicyPanel({ claimId }: Readonly<{ claimId: string }>) {
  const { data } = usePolicy(claimId);
  if (!data) return null;
  const { plan, name, ...limits } = data.plan_limits;

  return (
    <Panel title="Policy">
      <p>
        <strong>{name}</strong> <span className="number">{data.policy_id}</span>
      </p>
      <dl>
        <dt>Trip</dt>
        <dd>
          {data.trip.destination}, {date(data.trip.departs_on)} to{" "}
          {date(data.trip.returns_on)}
        </dd>
        <dt>Trip cost</dt>
        <dd className="number">{money(data.trip.trip_cost)}</dd>
        <dt>Bought</dt>
        <dd>
          {date(data.purchased_on)}, {data.sold_through}
        </dd>
        <dt>Travelers</dt>
        <dd>{data.travelers.join(", ")}</dd>
        <dt>Add-ons</dt>
        <dd>{data.add_ons.map(label).join(", ") || "None"}</dd>
      </dl>
      <details>
        <summary>{label(String(plan))} plan limits</summary>
        <dl>
          {Object.entries(limits).map(([key, value]) => (
            <div className="pair" key={key}>
              <dt>{label(key)}</dt>
              <dd className="number">{limit(key, Number(value))}</dd>
            </div>
          ))}
        </dl>
      </details>
    </Panel>
  );
}

export function HistoryPanel({ claimId }: Readonly<{ claimId: string }>) {
  const { data } = useHistory(claimId);
  if (!data) return null;

  return (
    <Panel title="Claim history">
      {data.length === 0 && <p className="muted">No earlier claims</p>}
      <ul className="plain">
        {data.map((previous) => (
          <li key={previous.claim_id}>
            <span className="number">{previous.claim_id}</span>{" "}
            {previous.summary}
            <div className="muted">
              Filed {date(previous.filed_on)}, {previous.outcome},{" "}
              {money(previous.amount_paid)} paid
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
