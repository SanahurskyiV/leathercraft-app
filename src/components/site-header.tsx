import type { ComponentType, ReactNode } from "react";
import { profileUrl } from "@/lib/instagram";
import { BrandLogo } from "./brand-logo";

// The site header (ADR-0004): a presentational server component. Every string, the home link
// and the Instagram handle come in as props, so the locale layout (next-intl) and the bilingual
// site-wide 404 (both message files) render the same frame. A fixed-height terracotta bar that
// stays on one line from 375 px; no link to a page that does not exist yet (spec AC-03). It links
// to the catalog page (catalog-browsing spec §5 Navigation).

export type HomeLinkComponent = ComponentType<{ href: string; className?: string; children?: ReactNode }>;

export type SiteHeaderProps = {
  brandName: string;
  /** Where the logo leads: "/" through a locale-aware HomeLink, or "/uk/" as a plain link. */
  homeHref: string;
  /** The locale-aware Link of @/i18n/navigation; a plain <a> when omitted (site-wide 404). */
  HomeLink?: HomeLinkComponent;
  /** The catalog page: "/catalog/" through HomeLink, or "/uk/catalog/" as a plain link. */
  catalogHref: string;
  catalogLabel: string;
  /** The single handle from the site settings (spec AC-07). */
  instagramHandle: string;
  instagramLabel: string;
  profileLabel: string;
};

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground";
const LINK =
  "inline-flex min-h-11 shrink-0 items-center rounded-sm px-2 text-sm font-medium tracking-wide whitespace-nowrap underline-offset-4 hover:underline";

export function SiteHeader({
  brandName,
  homeHref,
  HomeLink,
  catalogHref,
  catalogLabel,
  instagramHandle,
  instagramLabel,
  profileLabel,
}: SiteHeaderProps) {
  const Home = HomeLink ?? "a";
  return (
    <header className="bg-primary text-primary-foreground">
      <div className="mx-auto flex h-16 max-w-6xl flex-nowrap items-center justify-between gap-2 px-4">
        <Home href={homeHref} className={`inline-flex min-h-11 items-center rounded-sm ${FOCUS}`}>
          <BrandLogo name={brandName} />
        </Home>
        <nav className="flex shrink-0 flex-nowrap items-center">
          <Home href={catalogHref} className={`${LINK} ${FOCUS}`}>
            {catalogLabel}
          </Home>
          <a
            href={profileUrl(instagramHandle)}
            aria-label={`${profileLabel} @${instagramHandle}`}
            className={`${LINK} ${FOCUS}`}
          >
            {instagramLabel}
          </a>
        </nav>
      </div>
    </header>
  );
}
