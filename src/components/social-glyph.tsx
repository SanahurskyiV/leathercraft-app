import type { SocialNetwork } from "@/lib/social";

/**
 * Line glyphs drawn for this site (not the networks' official marks), 24 × 24, in currentColor.
 * Shared by the header and the footer, so both rows show the same icons.
 */
export function SocialGlyph({ network, className = "size-5" }: { network: SocialNetwork; className?: string }) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    className,
    "data-social-glyph": network,
  };
  if (network === "instagram") {
    return (
      <svg {...common}>
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (network === "threads") {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="3.5" />
        <path d="M15.5 12v1.5a2.5 2.5 0 0 0 5 0V12a8.5 8.5 0 1 0-3.4 6.8" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M14 3.5v11a3.5 3.5 0 1 1-3.5-3.5" />
      <path d="M14 3.5c.4 2.6 2.3 4.4 5 4.7" />
    </svg>
  );
}
