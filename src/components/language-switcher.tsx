"use client";

import { useLocale } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { LanguageSwitcherView, type LanguageSwitcherLabels } from "./language-switcher-view";

// The header's UA / EN switch (roadmap step 5): a small client island, because only the browser
// side knows the current path in every route. It links to the same page in the other language
// (slugs are shared across locales, CLAUDE.md IDs), so the static HTML already holds the right
// href and works without JavaScript; prefetch is off to keep the first view's bandwidth.

export function LanguageSwitcher(labels: LanguageSwitcherLabels) {
  const current = useLocale() as Locale;
  const pathname = usePathname();
  return (
    <LanguageSwitcherView
      current={current}
      locales={routing.locales}
      labels={labels}
      renderLink={(locale, props) => <Link {...props} href={pathname} locale={locale} prefetch={false} />}
    />
  );
}
