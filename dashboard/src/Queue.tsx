import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useQueue } from "./api";
import { label, money } from "./format";
import { Alert, OutcomeText, PageTitle, StatusBadge } from "./Parts";
import { Resets } from "./Resets";

export function Queue() {
  const { data, error } = useQueue();

  return (
    <>
      <PageTitle
        title="Claims queue"
        tagline="Every claim, and where it stands."
      />
      <Resets />
      {error && <Alert>{error}</Alert>}
      <Card>
        <Table>
          <TableHeader>
            <tr>
              <TableHead>Claim</TableHead>
              <TableHead>Summary</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">Claimed</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Decision</TableHead>
            </tr>
          </TableHeader>
          <TableBody>
            {data?.map((claim) => (
              <TableRow key={claim.claim_id}>
                <TableCell className="whitespace-nowrap">
                  <a href={`#/claims/${claim.claim_id}`}>{claim.claim_id}</a>
                </TableCell>
                <TableCell>{claim.summary}</TableCell>
                <TableCell>{label(claim.claim_type)}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {money(claim.amount_claimed)}
                </TableCell>
                <TableCell>
                  <StatusBadge status={claim.status} />
                </TableCell>
                <TableCell>
                  {claim.decision && (
                    <OutcomeText
                      outcome={claim.decision}
                      payout={claim.payout ?? 0}
                    />
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </>
  );
}
