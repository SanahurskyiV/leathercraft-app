/** Joins class names, skipping falsy ones (the shadcn/ui `cn` helper, without tailwind-merge). */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}
