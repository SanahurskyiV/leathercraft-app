import { profileUrl } from "@/lib/instagram";
import type { SocialProfile } from "@/lib/social";
import { SocialGlyph } from "./social-glyph";

// The site footer (ADR-0004): brand name, the brand's social profiles as icons, the Instagram
// profile in words, the links to the text pages (delivery and payment, about me) and the delivery
// note, one block per language. The locale layout passes one
// block; the bilingual site-wide 404 passes both, each with its home link (spec AC-05). Direction
// B «Warm sand»: the one dark surface of the page, oxblood with white text.

type FooterLink = { href: string; label: string };

export type FooterBlock = {
  lang: string;
  delivery: string;
  home?: FooterLink;
  /** The text pages, with their accessible group name (e.g. "Інформація"). */
  pages?: { label: string; links: FooterLink[] };
};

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
              {block.pages && (
                <nav lang={block.lang} aria-label={block.pages.label}>
                  <ul className="flex flex-wrap gap-x-6">
                    {block.pages.links.map((link) => (
                      <li key={link.href}>
                        <a className={LINK} href={link.href}>
                          {link.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>
              )}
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
