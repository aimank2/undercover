import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { message, signOff, useHandlers } from "./api";
import { Alert } from "./Parts";

export function SignOff({ claimId }: Readonly<{ claimId: string }>) {
  const { data: handlers } = useHandlers();
  const [handlerId, setHandlerId] = useState("");
  const [error, setError] = useState("");

  return (
    <div className="mt-3 space-y-2">
      <p className="font-bold text-orange-text">
        The payment is waiting for a handler's sign-off
      </p>
      <div className="flex flex-wrap gap-2">
        <Select value={handlerId} onValueChange={setHandlerId}>
          <SelectTrigger aria-label="Handler">
            <SelectValue placeholder="Choose your name" />
          </SelectTrigger>
          <SelectContent>
            {handlers?.map((handler) => (
              <SelectItem key={handler.handler_id} value={handler.handler_id}>
                {handler.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          disabled={!handlerId}
          onClick={() => {
            signOff(claimId, handlerId).catch((reason: unknown) => {
              setError(message(reason));
            });
          }}
        >
          Sign off and pay
        </Button>
      </div>
      {error && <Alert>{error}</Alert>}
    </div>
  );
}
