import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

// shadcn/ui-style badge primitive: a small uppercase label (availability) in the warm palette.

export type BadgeVariant = "default" | "secondary" | "muted";

const variants: Record<BadgeVariant, string> = {
  default: "bg-primary text-primary-foreground",
  secondary: "border border-border text-accent",
  muted: "bg-highlight text-muted-foreground",
};

export function Badge({
  variant = "default",
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-3 py-1 text-[0.6875rem] font-medium tracking-[0.08em] uppercase",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
