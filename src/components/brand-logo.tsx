import type { ReactNode } from "react";

// The brand logo area (ADR-0002): a fixed-size box holding the owner's wordmark as inline SVG
// paths coloured through currentColor, so the parent's role token (ink on the light header)
// colours it. Until the owner's outlined SVG arrives (spec §8 OQ 1, task T12) the box
// shows the brand name as text in the heading typeface: the AC-04 fallback, at the same size.

/** The owner's outlined wordmark paths. Empty until T12 inserts them. */
const WORDMARK: ReactNode = null;
/** The wordmark's own coordinate box; set together with WORDMARK. */
const WORDMARK_VIEWBOX = "0 0 176 40";

const BOX = "inline-flex h-10 w-44 shrink-0 items-center overflow-hidden";

export function BrandLogoView({ name, wordmark }: { name: string; wordmark?: ReactNode }) {
  return (
    <span data-brand-logo="" className={BOX}>
      {wordmark ? (
        <svg
          data-wordmark=""
          role="img"
          aria-label={name}
          viewBox={WORDMARK_VIEWBOX}
          fill="currentColor"
          className="h-full w-full"
        >
          {wordmark}
        </svg>
      ) : (
        <span className="font-serif text-xl leading-none font-medium tracking-tight whitespace-nowrap">{name}</span>
      )}
    </span>
  );
}

export function BrandLogo({ name }: { name: string }) {
  return <BrandLogoView name={name} wordmark={WORDMARK} />;
}
