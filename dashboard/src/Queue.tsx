import { useQueue } from "./api";
import { label, money } from "./format";
import { OutcomeText, StatusBadge } from "./Parts";

export function Queue() {
  const { data, error } = useQueue();

  return (
    <>
      <h1>Claims queue</h1>
      <p className="tagline">Every claim, and where it stands.</p>
      {error && <p role="alert">{error}</p>}
      <div className="panel scroll">
        <table>
          <thead>
            <tr>
              <th>Claim</th>
              <th>Summary</th>
              <th>Type</th>
              <th className="right">Claimed</th>
              <th>Status</th>
              <th>Decision</th>
            </tr>
          </thead>
          <tbody>
            {data?.map((claim) => (
              <tr key={claim.claim_id}>
                <td>
                  <a className="number" href={`#/claims/${claim.claim_id}`}>
                    {claim.claim_id}
                  </a>
                </td>
                <td>{claim.summary}</td>
                <td>{label(claim.claim_type)}</td>
                <td className="right number">{money(claim.amount_claimed)}</td>
                <td>
                  <StatusBadge status={claim.status} />
                </td>
                <td>
                  {claim.decision && (
                    <OutcomeText
                      outcome={claim.decision}
                      payout={claim.payout ?? 0}
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
