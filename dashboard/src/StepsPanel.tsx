import { useSteps } from "./api";
import { Panel } from "./Parts";

export function StepsPanel({ claimId }: Readonly<{ claimId: string }>) {
  const { data } = useSteps(claimId);

  return (
    <Panel title="What the agent did">
      {data?.length === 0 && <p className="muted">Nothing yet</p>}
      <ol className="steps">
        {data?.map((step, index) => (
          <li key={`${step.at}-${String(index)}`}>
            <strong>{step.title}</strong>
            <div className="muted">{step.detail}</div>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
