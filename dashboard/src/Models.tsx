import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { type ModelScore, useModelScores } from "./api";
import { CostChart } from "./CostChart";
import { Alert, PageTitle } from "./Parts";
import { accuracy, CLAIMS, cost } from "./scores";

function ScoreTable({ scores }: Readonly<{ scores: ModelScore[] }>) {
  return (
    <Table>
      <TableHeader>
        <tr>
          <TableHead>Model</TableHead>
          <TableHead className="text-right">Intelligence</TableHead>
          <TableHead className="text-right">Matching</TableHead>
          <TableHead className="text-right">Cost per task</TableHead>
          <TableHead className="text-right">Claims covered</TableHead>
        </tr>
      </TableHeader>
      <TableBody>
        {scores.map((score) => (
          <TableRow key={score.model}>
            <TableCell>{score.model}</TableCell>
            <TableCell className="text-right">{accuracy(score)}%</TableCell>
            <TableCell className="text-right">{score.correct}</TableCell>
            <TableCell className="text-right">
              {cost(score.cost_per_task)}
            </TableCell>
            <TableCell className="text-right">
              {score.claims_scored} of {CLAIMS}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function Models() {
  const { data, error } = useModelScores();

  return (
    <>
      <PageTitle
        title="Models"
        tagline="Intelligence vs. cost per task, on our own claims."
      />
      {error && <Alert>{error}</Alert>}
      {data?.length === 0 && (
        <Card>
          <p>
            No scores yet. Run the agent, then run uv run -m backend.score to
            score its runs.
          </p>
        </Card>
      )}
      {data && data.length > 0 && (
        <>
          <Card className="mb-4">
            <CostChart scores={data} />
          </Card>
          <Card>
            <ScoreTable scores={data} />
          </Card>
        </>
      )}
    </>
  );
}
