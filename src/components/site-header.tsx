import type { ComponentType, ReactNode } from "react";
import { profileUrl } from "@/lib/instagram";
import { BrandLogo } from "./brand-logo";

// The site header (ADR-0004): a presentational server component. Every string, the home link
// and the Instagram handle come in as props, so the locale layout (next-intl) and the bilingual
// site-wide 404 (both message files) render the same frame. Direction B «Warm sand»: a light,
// fixed-height bar on the white page with the brand name in the serif and a hairline below; it
// stays on one line from 375 px; no link to a page that does not exist yet (spec AC-03). It links
// to the catalog page (catalog-browsing spec §5 Navigation) and, in the locale layout, holds the
// UA / EN switch (roadmap step 5).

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
  /** The single handle from the site settings (spec AC-07). */
  instagramHandle: string;
  instagramLabel: string;
  profileLabel: string;
  /** The UA / EN switch of the locale layout; the bilingual site-wide 404 has none. */
  languageSwitcher?: ReactNode;
};

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const LINK =
  "inline-flex min-h-11 shrink-0 items-center rounded-sm px-1.5 text-xs font-medium tracking-[0.06em] whitespace-nowrap uppercase underline-offset-8 hover:text-accent hover:underline sm:px-3 sm:tracking-[0.14em]";

export function SiteHeader({
  brandName,
  homeHref,
  HomeLink,
  catalogHref,
  catalogLabel,
  instagramHandle,
  instagramLabel,
  profileLabel,
  languageSwitcher,
}: SiteHeaderProps) {
  const Home = HomeLink ?? "a";
  return (
    <header className="sticky top-0 z-20 grid h-16 grid-cols-[1fr_auto_1fr] flex-nowrap items-center border-b border-divider bg-background/95 px-3 text-foreground backdrop-blur sm:px-5 md:px-8">
      {/* Three zones after the gallery-shop layout the owner chose: the catalog on the left, the
          logo in the middle, Instagram and the language switch on the right. The logo comes first
          in the DOM (and in the tab order); `order` places it in the middle. */}
      <Home href={homeHref} className={`order-2 inline-flex min-h-11 items-center justify-center rounded-sm ${FOCUS}`}>
        <BrandLogo name={brandName} />
      </Home>
      <Home href={catalogHref} className={`order-1 justify-self-start ${LINK} ${FOCUS}`}>
        {catalogLabel}
      </Home>
      <nav className="order-3 flex shrink-0 flex-nowrap items-center justify-self-end">
        <a
          href={profileUrl(instagramHandle)}
          aria-label={`${profileLabel} @${instagramHandle}`}
          className={`${LINK} min-w-11 justify-center ${FOCUS}`}
        >
          {/* Below 640 px the header has no room for the word next to the language switch: the
              profile link shows the Instagram glyph there, with the same accessible name. */}
          <span className="hidden sm:inline">{instagramLabel}</span>
          <svg
            data-instagram-glyph=""
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            aria-hidden="true"
            className="size-5 sm:hidden"
          >
            <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
            <circle cx="12" cy="12" r="4" />
            <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
          </svg>
        </a>
        {languageSwitcher}
      </nav>
    </header>
  );
}
