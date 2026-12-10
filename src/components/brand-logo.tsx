import type { ReactNode } from "react";

// The brand logo area (ADR-0002): a fixed-size box holding the owner's wordmark as inline SVG
// paths coloured through currentColor, so the parent's role token (ink on the light header)
// colours it. Until the owner's outlined SVG arrives (spec §8 OQ 1, task T12) the box
// shows the brand name as text in the heading typeface: the AC-04 fallback, at the same size.

/** The owner's outlined wordmark paths. Empty until T12 inserts them. */
const WORDMARK: ReactNode = null;
/** The wordmark's own coordinate box; set together with WORDMARK. */
const WORDMARK_VIEWBOX = "0 0 176 40";

const BOX = "inline-flex h-10 w-36 shrink-0 sm:w-44 items-center justify-center overflow-hidden";

export function BrandLogoView({ name, wordmark }: { name: string; wordmark?: ReactNode }) {
  // The text fallback echoes the leather logo: the surname in spaced capitals, the craft below.
  const [first, ...others] = name.split(" ");
  const rest = others.join(" ");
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
        <>
          <span className="sr-only">{name}</span>
          <span aria-hidden="true" className="flex w-full flex-col items-center leading-none">
            <span className="font-serif text-xl font-medium tracking-[0.32em] uppercase">{first}</span>
            {rest && <span className="mt-1 text-[0.55rem] tracking-[0.42em] uppercase">{rest}</span>}
          </span>
        </>
      )}
    </span>
  );
}

export function BrandLogo({ name }: { name: string }) {
  return <BrandLogoView name={name} wordmark={WORDMARK} />;
}
