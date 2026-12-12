import { AlertDialog as Primitive } from "radix-ui";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

/** A button that asks for confirmation before it acts. */
export function ConfirmButton({
  label,
  description,
  onConfirm,
}: Readonly<{ label: string; description: ReactNode; onConfirm: () => void }>) {
  return (
    <Primitive.Root>
      <Primitive.Trigger asChild>
        <Button variant="secondary">{label}</Button>
      </Primitive.Trigger>
      <Primitive.Portal>
        <Primitive.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Primitive.Content className="fixed top-1/2 left-1/2 z-50 w-[min(28rem,calc(100%-2rem))] -translate-1/2 rounded-2xl bg-card p-6 text-card-foreground">
          <Primitive.Title className="text-lg font-bold">
            {label}
          </Primitive.Title>
          <Primitive.Description className="mt-2 text-muted-foreground">
            {description}
          </Primitive.Description>
          <div className="mt-6 flex justify-end gap-2">
            <Primitive.Cancel asChild>
              <Button variant="secondary">Cancel</Button>
            </Primitive.Cancel>
            <Primitive.Action asChild>
              <Button variant="destructive" onClick={onConfirm}>
                {label}
              </Button>
            </Primitive.Action>
          </div>
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
