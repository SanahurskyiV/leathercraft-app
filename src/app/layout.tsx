import type { ReactNode } from "react";

// The real root layout (with <html lang>) is src/app/[locale]/layout.tsx.
// This pass-through exists so the global not-found page has a root layout.
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
