import { useHistory, usePolicy } from "./api";
import { date, label, money } from "./format";
import { Details, Panel } from "./Parts";

function limit(name: string, value: number) {
  return name.endsWith("hours") ? `${String(value)} hours` : money(value);
}

export function PolicyPanel({ claimId }: Readonly<{ claimId: string }>) {
  const { data } = usePolicy(claimId);
  if (!data) return null;
  const { plan, name, ...limits } = data.plan_limits;
  const { trip } = data;

  return (
    <Panel title="Policy">
      <p>
        <strong>{name}</strong> {data.policy_id}
      </p>
      <Details
        entries={[
          [
            "Trip",
            `${trip.destination}, ${date(trip.departs_on)} to ${date(trip.returns_on)}`,
          ],
          ["Trip cost", money(trip.trip_cost)],
          ["Bought", `${date(data.purchased_on)}, ${data.sold_through}`],
          ["Travelers", data.travelers.join(", ")],
          ["Add-ons", data.add_ons.map(label).join(", ") || "None"],
        ]}
      />
      <details>
        <summary className="cursor-pointer">
          {label(String(plan))} plan limits
        </summary>
        <Details
          entries={Object.entries(limits).map(([key, value]) => [
            label(key),
            limit(key, Number(value)),
          ])}
        />
      </details>
    </Panel>
  );
}

export function HistoryPanel({ claimId }: Readonly<{ claimId: string }>) {
  const { data } = useHistory(claimId);
  if (!data) return null;

  return (
    <Panel title="Claim history">
      {data.length === 0 && (
        <p className="text-muted-foreground">No earlier claims</p>
      )}
      <ul>
        {data.map((previous) => (
          <li className="mb-3" key={previous.claim_id}>
            <span>{previous.claim_id}</span> <span>{previous.summary}</span>
            <div className="text-muted-foreground">
              Filed {date(previous.filed_on)}, {previous.outcome},{" "}
              {money(previous.amount_paid)} paid
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
