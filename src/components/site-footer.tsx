import { instagramUrl } from "./site-header";

// The site footer (ADR-0004): brand name, the single Instagram profile and the delivery note,
// one block per language. The locale layout passes one block; the bilingual site-wide 404 passes
// both, each with its home link (spec AC-05).

export type FooterBlock = { lang: string; delivery: string; home?: { href: string; label: string } };

export type SiteFooterProps = {
  brandName: string;
  instagramHandle: string;
  profileLabel: string;
  blocks: FooterBlock[];
};

const LINK =
  "inline-flex min-h-11 items-center rounded-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground";

export function SiteFooter({ brandName, instagramHandle, profileLabel, blocks }: SiteFooterProps) {
  return (
    <footer className="bg-primary text-primary-foreground">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm">
        <p className="font-serif text-xl font-semibold">{brandName}</p>
        <p className="flex flex-wrap items-center gap-x-2">
          <span>{profileLabel}</span>
          <a className={LINK} href={instagramUrl(instagramHandle)}>
            @{instagramHandle}
          </a>
        </p>
        {blocks.map((block) => (
          <div key={block.lang} className="flex flex-col gap-1">
            <p lang={block.lang}>{block.delivery}</p>
            {block.home && (
              <a lang={block.lang} className={`${LINK} self-start`} href={block.home.href}>
                {block.home.label}
              </a>
            )}
          </div>
        ))}
      </div>
    </footer>
  );
}
