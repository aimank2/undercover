import { type Claim, useClaim } from "./api";
import { date, label, money } from "./format";
import { OutcomeText, Panel, StatusBadge } from "./Parts";
import { HistoryPanel, PolicyPanel } from "./PolicyPanels";
import { SignOff } from "./SignOff";
import { StepsPanel } from "./StepsPanel";

function DecisionPanel({ claim }: Readonly<{ claim: Claim }>) {
  const { decision, payment, sign_off: signOff } = claim;

  return (
    <Panel title="Decision">
      {!decision && <p className="muted">No decision yet</p>}
      {decision && (
        <>
          <p className="large">
            <OutcomeText outcome={decision.decision} payout={decision.payout} />
          </p>
          <p>{decision.reason}</p>
          <p className="muted">{decision.section}</p>
        </>
      )}
      {payment && (
        <p>
          Paid <span className="number">{money(payment.amount)}</span> on{" "}
          {date(payment.paid_at)}
        </p>
      )}
      {signOff && (
        <p>
          Signed off by {signOff.handler_name} on {date(signOff.signed_at)}
        </p>
      )}
      {claim.status === "waiting_sign_off" && (
        <SignOff claimId={claim.claim_id} />
      )}
      {claim.status === "decided" &&
        decision?.decision === "approve" &&
        !payment && <p className="warning">Not paid</p>}
    </Panel>
  );
}

function ClaimPanels({ claim }: Readonly<{ claim: Claim }>) {
  return (
    <>
      <Panel title="Customer's story">
        <p>{claim.story}</p>
      </Panel>
      <Panel title="Items claimed">
        <table>
          <tbody>
            {claim.items.map((item) => (
              <tr key={item.description}>
                <td>{item.description}</td>
                <td>{label(item.category)}</td>
                <td className="right number">{money(item.amount)}</td>
              </tr>
            ))}
            <tr className="total">
              <td colSpan={2}>Total</td>
              <td className="right number">{money(claim.amount_claimed)}</td>
            </tr>
          </tbody>
        </table>
      </Panel>
      <Panel title="Documents">
        {claim.documents.map((document) => (
          <article key={document.name}>
            <h3>{document.name}</h3>
            <p className="muted">{label(document.type)}</p>
            <p>{document.content}</p>
          </article>
        ))}
      </Panel>
    </>
  );
}

export function ClaimView({ claimId }: Readonly<{ claimId: string }>) {
  const { data: claim, error } = useClaim(claimId);

  if (!claim)
    return error ? (
      <p role="alert">{error}</p>
    ) : (
      <p className="muted">Loading</p>
    );

  return (
    <>
      <p>
        <a href="#/">Back to the queue</a>
      </p>
      <h1>{claim.claim_id}</h1>
      <p>
        <StatusBadge status={claim.status} /> {claim.summary}
      </p>
      <p className="muted">
        {label(claim.claim_type)}, {claim.incident_location}. Incident{" "}
        {date(claim.incident_date)}, filed {date(claim.submitted_on)}
      </p>
      <div className="columns">
        <div>
          <ClaimPanels claim={claim} />
        </div>
        <div>
          <DecisionPanel claim={claim} />
          <StepsPanel claimId={claimId} />
          <PolicyPanel claimId={claimId} />
          <HistoryPanel claimId={claimId} />
        </div>
      </div>
    </>
  );
}
