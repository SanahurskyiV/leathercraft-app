import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

// shadcn/ui-style button primitive (no Radix / cva dependency: two variants are enough here).
// Direction B «Warm sand»: a pill; the main one is oxblood with white text, the outline one sits on
// whatever surface it is placed on.

export type ButtonVariant = "default" | "outline";

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-6 text-sm font-medium tracking-wide transition-colors " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50";

const variants: Record<ButtonVariant, string> = {
  default: "bg-primary text-primary-foreground hover:bg-primary-hover",
  outline: "border border-border bg-transparent text-foreground hover:bg-highlight",
};

export function buttonClasses(variant: ButtonVariant = "default", className?: string): string {
  return cn(base, variants[variant], className);
}

export function Button({
  variant = "default",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return <button type={type} className={buttonClasses(variant, className)} {...props} />;
}

/** An external link styled as a button. */
export function ButtonLink({
  variant = "default",
  className,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: ButtonVariant }) {
  return <a className={buttonClasses(variant, className)} {...props} />;
}
