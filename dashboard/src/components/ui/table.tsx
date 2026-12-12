import { cn } from "cn";
import type { ComponentProps } from "react";

export function Table({
  className,
  ...props
}: Readonly<ComponentProps<"table">>) {
  return (
    <div className="relative w-full overflow-x-auto">
      <table className={cn("w-full text-sm", className)} {...props} />
    </div>
  );
}

export function TableHeader(props: Readonly<ComponentProps<"thead">>) {
  return <thead {...props} />;
}

export function TableBody(props: Readonly<ComponentProps<"tbody">>) {
  return <tbody {...props} />;
}

export function TableRow({
  className,
  ...props
}: Readonly<ComponentProps<"tr">>) {
  return <tr className={cn("hover:bg-muted/50", className)} {...props} />;
}

export function TableHead({
  className,
  ...props
}: Readonly<ComponentProps<"th">>) {
  return (
    <th
      className={cn(
        "px-2 py-2 text-left font-medium whitespace-nowrap text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

export function TableCell({
  className,
  ...props
}: Readonly<ComponentProps<"td">>) {
  return <td className={cn("px-2 py-2 align-top", className)} {...props} />;
}
