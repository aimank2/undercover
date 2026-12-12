import { useState } from "react";
import { ConfirmButton } from "@/components/ui/alert-dialog";
import { message, reset } from "./api";
import { Alert } from "./Parts";

export function Resets() {
  const [error, setError] = useState("");
  const run = (what: "claims" | "sign-offs") => {
    setError("");
    reset(what).catch((reason: unknown) => {
      setError(message(reason));
    });
  };

  return (
    <div className="mb-4">
      <div className="flex flex-wrap gap-2">
        <ConfirmButton
          label="Reset all claims"
          description="Every claim goes back to waiting. Its decision, payment, sign-off and steps are cleared. The run history is kept."
          onConfirm={() => {
            run("claims");
          }}
        />
        <ConfirmButton
          label="Reset all sign-offs"
          description="Every signed-off claim goes back to waiting for sign-off, and its payment is undone. Decisions and the run history are kept."
          onConfirm={() => {
            run("sign-offs");
          }}
        />
      </div>
      {error && <Alert>{error}</Alert>}
    </div>
  );
}
