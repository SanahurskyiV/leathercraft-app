import type { ComponentType, ReactNode } from "react";
import type { SocialProfile } from "@/lib/social";
import { BrandLogo } from "./brand-logo";
import { SocialGlyph } from "./social-glyph";

// The site header (ADR-0004): a presentational server component. Every string, the home link
// and the Instagram handle come in as props, so the locale layout (next-intl) and the bilingual
// site-wide 404 (both message files) render the same frame. Direction B «Warm sand»: a light,
// fixed-height bar on the white page with the brand name in the serif and a hairline below; it
// stays on one line from 375 px; no link to a page that does not exist yet (spec AC-03). It links
// to the catalog page (catalog-browsing spec §5 Navigation), to every social profile of the brand
// (Instagram first, then Threads and TikTok when the site settings name them) and, in the locale
// layout, holds the UA / EN switch (roadmap step 5).

export type HomeLinkComponent = ComponentType<{ href: string; className?: string; children?: ReactNode }>;

export type SiteHeaderProps = {
  brandName: string;
  /** Where the logo leads: "/" through a locale-aware HomeLink, or "/ua/" as a plain link. */
  homeHref: string;
  /** The locale-aware Link of @/i18n/navigation; a plain <a> when omitted (site-wide 404). */
  HomeLink?: HomeLinkComponent;
  /** The catalog page: "/catalog/" through HomeLink, or "/ua/catalog/" as a plain link. */
  catalogHref: string;
  catalogLabel: string;
  /** Every social profile from the site settings, Instagram first (socialProfiles()). */
  socials: SocialProfile[];
  /** Accessible name of the profile row, e.g. "Ми в соцмережах". */
  socialLabel: string;
  /** Accessible name of one profile link, with {network} replaced, e.g. "Наш профіль у {network}". */
  socialProfileLabel: string;
  /** The UA / EN switch of the locale layout; the bilingual site-wide 404 has none. */
  languageSwitcher?: ReactNode;
};

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const LINK =
  "inline-flex min-h-11 shrink-0 items-center rounded-sm px-1.5 text-xs font-medium tracking-[0.06em] whitespace-nowrap uppercase underline-offset-8 hover:text-accent hover:underline sm:px-3 sm:tracking-[0.14em]";

/** A profile link: a 28 px glyph target on phones (three of them fit next to the language switch
 * at 375 px), the network's name from 1024 px. */
const SOCIAL_LINK =
  "inline-flex min-h-11 min-w-7 shrink-0 items-center justify-center rounded-sm px-1 text-xs font-medium tracking-[0.14em] whitespace-nowrap uppercase underline-offset-8 hover:text-accent hover:underline sm:min-w-11 sm:px-3";

export function SiteHeader({
  brandName,
  homeHref,
  HomeLink,
  catalogHref,
  catalogLabel,
  socials,
  socialLabel,
  socialProfileLabel,
  languageSwitcher,
}: SiteHeaderProps) {
  const Home = HomeLink ?? "a";
  return (
    <header className="sticky top-0 z-20 grid h-16 grid-cols-[1fr_auto_1fr] flex-nowrap items-center border-b border-divider bg-background/95 px-3 text-foreground backdrop-blur sm:px-5 md:px-8">
      {/* Three zones after the gallery-shop layout the owner chose: the catalog on the left, the
          logo in the middle, the social profiles and the language switch on the right. The logo comes first
          in the DOM (and in the tab order); `order` places it in the middle. */}
      <Home href={homeHref} className={`order-2 inline-flex min-h-11 items-center justify-center rounded-sm ${FOCUS}`}>
        <BrandLogo name={brandName} />
      </Home>
      <Home href={catalogHref} className={`order-1 justify-self-start ${LINK} ${FOCUS}`}>
        {catalogLabel}
      </Home>
      <nav className="order-3 flex shrink-0 flex-nowrap items-center justify-self-end">
        {/* Below 1024 px the header has no room for the words next to the language switch: each
            profile link shows its glyph there, with the same accessible name. */}
        <ul aria-label={socialLabel} className="flex flex-nowrap items-center">
          {socials.map((s) => (
            <li key={s.network}>
              <a
                href={s.href}
                aria-label={`${socialProfileLabel.replace("{network}", s.name)}: @${s.handle}`}
                className={`${SOCIAL_LINK} ${FOCUS}`}
              >
                <span className="hidden lg:inline">{s.name}</span>
                <SocialGlyph network={s.network} className="size-5 lg:hidden" />
              </a>
            </li>
          ))}
        </ul>
        {languageSwitcher}
      </nav>
    </header>
  );
}
