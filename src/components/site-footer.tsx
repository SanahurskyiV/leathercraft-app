import { profileUrl } from "@/lib/instagram";
import type { SocialNetwork, SocialProfile } from "@/lib/social";

// The site footer (ADR-0004): brand name, the brand's social profiles as icons, the Instagram
// profile in words and the delivery note, one block per language. The locale layout passes one
// block; the bilingual site-wide 404 passes both, each with its home link (spec AC-05). Direction
// B «Warm sand»: the one dark surface of the page, oxblood with white text.

export type FooterBlock = { lang: string; delivery: string; home?: { href: string; label: string } };

export type SiteFooterProps = {
  brandName: string;
  instagramHandle: string;
  profileLabel: string;
  blocks: FooterBlock[];
  /** Every social profile, Instagram first; shown as a row of icons. */
  socials?: SocialProfile[];
  /** Accessible name of the icon row, e.g. "Ми в соцмережах". */
  socialLabel?: string;
  /** Accessible name of one icon link, with {network} replaced, e.g. "Наш профіль у {network}". */
  socialProfileLabel?: string;
};

const LINK =
  "inline-flex min-h-11 items-center rounded-sm underline decoration-primary-muted-foreground underline-offset-4 hover:decoration-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground";

const ICON_LINK =
  "inline-flex size-11 items-center justify-center rounded-full border border-primary-muted-foreground/60 transition-colors hover:border-primary-foreground hover:bg-primary-foreground hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground";

/** Line glyphs drawn for this site (not the networks' official marks), 24 × 24, in currentColor. */
function SocialGlyph({ network }: { network: SocialNetwork }) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    className: "size-5",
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

export function SiteFooter({
  brandName,
  instagramHandle,
  profileLabel,
  blocks,
  socials = [],
  socialLabel,
  socialProfileLabel = "{network}",
}: SiteFooterProps) {
  return (
    <footer className="bg-primary text-primary-foreground">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 text-sm md:grid-cols-[1.4fr_1fr] md:px-8 md:py-16">
        <div className="flex flex-col gap-5">
          <p className="font-serif text-3xl font-medium tracking-tight md:text-4xl">{brandName}</p>
          {socials.length > 0 && (
            <ul aria-label={socialLabel} className="flex flex-wrap gap-3">
              {socials.map((s) => (
                <li key={s.network}>
                  <a
                    href={s.href}
                    aria-label={`${socialProfileLabel.replace("{network}", s.name)}: @${s.handle}`}
                    className={ICON_LINK}
                  >
                    <SocialGlyph network={s.network} />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex flex-col gap-4">
          <p className="flex flex-wrap items-center gap-x-2 text-primary-muted-foreground">
            <span>{profileLabel}</span>
            <a className={`${LINK} text-primary-foreground`} href={profileUrl(instagramHandle)}>
              @{instagramHandle}
            </a>
          </p>
          {blocks.map((block) => (
            <div key={block.lang} className="flex flex-col gap-1">
              <p lang={block.lang} className="text-primary-muted-foreground">
                {block.delivery}
              </p>
              {block.home && (
                <a lang={block.lang} className={`${LINK} self-start`} href={block.home.href}>
                  {block.home.label}
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
    </footer>
  );
}
