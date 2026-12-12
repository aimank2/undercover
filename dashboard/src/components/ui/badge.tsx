import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import type { ComponentProps } from "react";

const variants = cva(
  "inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
  {
    variants: {
      variant: {
        neutral: "bg-muted text-muted-foreground",
        blue: "bg-primary text-primary-foreground",
        sage: "bg-sage text-ink",
        sand: "bg-sand text-ink",
      },
    },
  },
);

export function Badge({
  className,
  variant,
  ...props
}: Readonly<ComponentProps<"span"> & VariantProps<typeof variants>>) {
  return <span className={cn(variants({ variant }), className)} {...props} />;
}
