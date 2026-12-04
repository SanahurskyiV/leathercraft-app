import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

// shadcn/ui-style badge primitive.

export type BadgeVariant = "default" | "secondary" | "muted";

const variants: Record<BadgeVariant, string> = {
  default: "bg-primary text-primary-foreground",
  secondary: "border border-primary text-primary",
  muted: "border border-border bg-highlight text-muted-foreground",
};

export function Badge({
  variant = "default",
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-3 py-1 text-xs font-medium",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
