import { Fragment, type ReactNode } from "react";

// The markup of the UA / EN switch, without next-intl, so it renders in unit tests as is.
// The current language is plain text marked aria-current; every other one is a link carrying
// hreflang and lang, named in its own language for screen readers («English», «Українська»).
// Below 640 px only the link to the other language shows: the header has no room for both.

export type LanguageSwitcherLabels = {
  /** The nav's accessible name, in the page's language («Мова сайту» / «Site language»). */
  label: string;
  /** The visible short code of each locale: UA, EN. */
  short: Record<string, string>;
  /** Each language's own name: «Українська», «English». */
  names: Record<string, string>;
};

type LinkProps = { className: string; hrefLang: string; lang: string; "aria-label": string; children: ReactNode };

export type LanguageSwitcherViewProps = {
  current: string;
  locales: readonly string[];
  labels: LanguageSwitcherLabels;
  renderLink: (locale: string, props: LinkProps) => ReactNode;
};

// No display utility here: the current item is `hidden sm:inline-flex`, the link `inline-flex`.
const ITEM =
  "min-h-11 min-w-9 items-center justify-center rounded-sm px-1 text-xs font-medium tracking-[0.06em] uppercase sm:tracking-[0.14em]";
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export function LanguageSwitcherView({ current, locales, labels, renderLink }: LanguageSwitcherViewProps) {
  return (
    <nav aria-label={labels.label} className="flex shrink-0 items-center sm:ml-2 sm:border-l sm:border-divider sm:pl-2">
      {locales.map((locale) =>
        locale === current ? (
          <span key={locale} aria-current="true" lang={locale} className={`${ITEM} hidden text-accent sm:inline-flex`}>
            {labels.short[locale]}
          </span>
        ) : (
          <Fragment key={locale}>
            {renderLink(locale, {
              className: `${ITEM} inline-flex text-muted-foreground underline-offset-8 hover:text-accent hover:underline ${FOCUS}`,
              hrefLang: locale,
              lang: locale,
              "aria-label": labels.names[locale],
              children: labels.short[locale],
            })}
          </Fragment>
        ),
      )}
    </nav>
  );
}
