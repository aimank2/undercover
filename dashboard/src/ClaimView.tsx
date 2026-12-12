import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { type Claim, useClaim } from "./api";
import { date, label, money } from "./format";
import { Alert, OutcomeText, Panel, StatusBadge } from "./Parts";
import { HistoryPanel, PolicyPanel } from "./PolicyPanels";
import { SignOff } from "./SignOff";
import { StepsPanel } from "./StepsPanel";

function DecisionPanel({ claim }: Readonly<{ claim: Claim }>) {
  const { decision, payment, sign_off: signOff } = claim;

  return (
    <Panel title="Decision">
      {!decision && <p className="text-muted-foreground">No decision yet</p>}
      {decision && (
        <div className="space-y-2">
          <p className="text-xl">
            <OutcomeText outcome={decision.decision} payout={decision.payout} />
          </p>
          <p>{decision.reason}</p>
          <p className="text-muted-foreground">{decision.section}</p>
        </div>
      )}
      {payment && (
        <p className="mt-2">
          Paid {money(payment.amount)} on {date(payment.paid_at)}
        </p>
      )}
      {signOff && (
        <p className="mt-2">
          Signed off by {signOff.handler_name} on {date(signOff.signed_at)}
        </p>
      )}
      {claim.status === "waiting_sign_off" && (
        <SignOff claimId={claim.claim_id} />
      )}
      {claim.status === "decided" &&
        decision?.decision === "approve" &&
        !payment && <p className="font-bold text-orange-text">Not paid</p>}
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
        <Table>
          <TableBody>
            {claim.items.map((item) => (
              <TableRow key={item.description}>
                <TableCell>{item.description}</TableCell>
                <TableCell>{label(item.category)}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {money(item.amount)}
                </TableCell>
              </TableRow>
            ))}
            <TableRow className="font-bold">
              <TableCell colSpan={2}>Total</TableCell>
              <TableCell className="text-right tabular-nums">
                {money(claim.amount_claimed)}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </Panel>
      <Panel title="Documents">
        {claim.documents.map((document) => (
          <article key={document.name}>
            <h3>{document.name}</h3>
            <p className="text-muted-foreground">{label(document.type)}</p>
            <p className="mt-2">{document.content}</p>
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
      <Alert>{error}</Alert>
    ) : (
      <p className="text-muted-foreground">Loading</p>
    );

  return (
    <>
      <p>
        <a href="#/">Back to the queue</a>
      </p>
      <h1>{claim.claim_id}</h1>
      <p className="flex items-center gap-2">
        <StatusBadge status={claim.status} /> {claim.summary}
      </p>
      <p className="my-2 text-muted-foreground">
        {label(claim.claim_type)}, {claim.incident_location}. Incident{" "}
        {date(claim.incident_date)}, filed {date(claim.submitted_on)}
      </p>
      <div className="grid gap-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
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
