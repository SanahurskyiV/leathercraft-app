import { profileUrl } from "@/lib/instagram";

// The site footer (ADR-0004): brand name, the single Instagram profile and the delivery note,
// one block per language. The locale layout passes one block; the bilingual site-wide 404 passes
// both, each with its home link (spec AC-05). Direction B «Warm sand»: the one dark surface of
// the page, oxblood with white text, closing the warm page like the back cover of a catalogue.

export type FooterBlock = { lang: string; delivery: string; home?: { href: string; label: string } };

export type SiteFooterProps = {
  brandName: string;
  instagramHandle: string;
  profileLabel: string;
  blocks: FooterBlock[];
};

const LINK =
  "inline-flex min-h-11 items-center rounded-sm underline decoration-primary-muted-foreground underline-offset-4 hover:decoration-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground";

export function SiteFooter({ brandName, instagramHandle, profileLabel, blocks }: SiteFooterProps) {
  return (
    <footer className="bg-primary text-primary-foreground">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 text-sm md:grid-cols-[1.4fr_1fr] md:px-8 md:py-16">
        <p className="font-serif text-3xl font-medium tracking-tight md:text-4xl">{brandName}</p>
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
