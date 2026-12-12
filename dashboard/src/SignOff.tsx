import { useState } from "react";
import { signOff, useHandlers } from "./api";

export function SignOff({ claimId }: Readonly<{ claimId: string }>) {
  const { data: handlers } = useHandlers();
  const [handlerId, setHandlerId] = useState("");
  const [error, setError] = useState("");

  return (
    <div>
      <p className="warning">The payment is waiting for a handler's sign-off</p>
      <select
        aria-label="Handler"
        value={handlerId}
        onChange={(event) => {
          setHandlerId(event.target.value);
        }}
      >
        <option value="">Choose your name</option>
        {handlers?.map((handler) => (
          <option key={handler.handler_id} value={handler.handler_id}>
            {handler.name}
          </option>
        ))}
      </select>
      <button
        type="button"
        disabled={!handlerId}
        onClick={() => {
          signOff(claimId, handlerId).catch((reason: unknown) => {
            setError(String(reason));
          });
        }}
      >
        Sign off and pay
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
