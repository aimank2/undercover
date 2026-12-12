import { useSteps } from "./api";
import { Panel } from "./Parts";

export function StepsPanel({ claimId }: Readonly<{ claimId: string }>) {
  const { data } = useSteps(claimId);

  return (
    <Panel title="What the agent did">
      {data?.length === 0 && (
        <p className="text-muted-foreground">Nothing yet</p>
      )}
      <ol className="list-decimal space-y-1 pl-5">
        {data?.map((step, index) => (
          <li className="wrap-anywhere" key={`${step.at}-${String(index)}`}>
            <strong>{step.title}</strong>
            <div className="text-muted-foreground">{step.detail}</div>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
