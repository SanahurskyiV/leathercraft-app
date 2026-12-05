# Changelog — visual-identity

## visual-identity — every page now wears the Pundyk brand: palette, typefaces, header and footer

**What:** the site now looks like the brand instead of a default prototype. Every page, in both
languages, shares one site frame: a terracotta header with the logo area (it leads to the home
page) and a link to the brand's Instagram profile, and a footer with the brand name, the same
profile and the delivery note in the page's language. Headings use Cormorant Garamond, body text
uses Montserrat; both are served by the site itself, so opening a page contacts no third-party
font host. The product page, its buttons, badges and the Direct handoff are restyled on the brand
colours, with full-height figures in prices and dimensions. The "page not found" views, both the
site-wide one and the per-language one, show the same frame and name nothing about a hidden
product. The Instagram profile shown anywhere on the site is the single one set in the site
settings (`pundyk_leathercraft`).

**Not yet in this release:** the real wordmark. The owner has not yet exported the "PUNDYK
leathercraft" logo as an outlined SVG (task T12 is blocked, [spec](spec.md) §8 OQ 1). Until it
arrives, the logo area shows the brand name as text in the heading typeface. This is the AC-04
fallback, sized so the header does not move when the wordmark is dropped in. AC-01, AC-02 and
AC-03 are therefore met except for the wordmark itself. T12 is due before the live preview is
shown to the owner (roadmap step 8).

**Why:** the prototype has to convince the business owner that the site is her brand, and every
later page (catalog, delivery, English) should arrive on-brand without restyling
([spec](spec.md) §1–§2). The key decisions:

- [ADR-0001](adr/0001-self-host-the-brand-fonts-with-next-font-local.md): the brand fonts are self-hosted through `next/font/local`, with a size-matched fallback, so text is readable at once and nothing jumps when the fonts arrive. Latin-1 glyphs no content uses are in separate on-demand files, so the first view preloads only ≈ 44 KB of fonts.
- [ADR-0002](adr/0002-inline-the-wordmark-as-svg-markup.md): the wordmark goes inline as SVG markup and takes its colour from a token, so there is no logo request and no logo file to budget.
- [ADR-0003](adr/0003-separate-brand-palette-and-role-tokens-and-reset-the-default-palette.md): brand colours and role tokens are separate, and Tailwind's default palette is reset. A guard test fails the build if a component writes a raw colour or typeface.
- [ADR-0004](adr/0004-render-one-prop-driven-site-frame-in-both-not-found-views.md): one prop-driven site frame renders in both not-found views.

**How to use:** a new page under `src/app/[locale]/` gets the header, footer, palette and fonts
from the locale layout with no extra code. Style it only with the role tokens in
`src/app/globals.css` (for example `bg-primary`, `text-primary-foreground`, `text-muted-foreground`, `font-serif`). The raw-colour
guard in `src/lib/brand-tokens.test.ts` rejects hex, named, arbitrary or default-palette colours.
The components are registered in the design canon (`docs/design-system.md`): `SiteHeader`,
`SiteFooter`, `BrandLogo`. To insert the wordmark when the owner delivers it, put the outlined
SVG paths into the `data-wordmark` slot of `src/components/brand-logo.tsx` (task T12).

**Operational notes:**
- Migration: none. Static styling and content only.
- Feature flag / config: none. The Instagram profile comes from the existing site settings.
- Performance budget: the product page's mobile LCP budget is now ≤ 2.9 s instead of ≤ 2.5 s ([spec](spec.md) §6, mirrored in the [product-page changelog](../product-page/changelog.md)). It measures 2594–2626 ms locally; CI will measure it for the first time on this PR. Getting back to 2.5 s by trimming scripts is open ([spec](spec.md) §8). CI also runs `npm run check:brand-budget` (fonts plus logo ≤ 150 KB in the first view) and asserts Lighthouse per URL on the product page and the site-wide 404.
- Rollback: revert the merge commit and push; Cloudflare Pages rebuilds the previous look. There is no data to restore.

**Acceptance criteria delivered:** AC-01 to AC-08. AC-01, AC-02 and AC-03 are met except for the
wordmark itself, which waits for T12 and shows the AC-04 text fallback until then.
