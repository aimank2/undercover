import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import type { ComponentProps } from "react";

const variants = cva(
  "inline-flex h-9 cursor-pointer items-center justify-center rounded-full px-4 text-sm font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        secondary: "bg-muted text-foreground hover:bg-muted/80",
        destructive: "bg-destructive text-white hover:bg-destructive/90",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export function Button({
  className,
  variant,
  ...props
}: Readonly<ComponentProps<"button"> & VariantProps<typeof variants>>) {
  return (
    <button
      type="button"
      className={cn(variants({ variant }), className)}
      {...props}
    />
  );
}
