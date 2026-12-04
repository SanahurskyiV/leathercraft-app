---
status: Living
tool: figma
figma_file: "https://www.figma.com/design/iWBSaHinbBRauUMyHvMTaD/Pundyk-Leathercraft-%E2%80%94-design"
pen_file: ""
updated_at: "2026-12-04"
---

# Design system — pundyk-leathercraft-site

> The project's **design canon**, produced once per repo by `design-system` and read by
> `ux-flows` / `screens` / `implement` / `review`. Committed — the tool choice and the inventory
> are team-wide, not per-developer. `architecture-map.md` §Frontend / UI foundation stays the
> inventory of the **code**; this file is the **design-side** canon (tool, posture, tokens,
> component inventory, cross-screen conventions). Refresh via `/sdd:design-system` when the
> foundation changes.

## Platform posture

- **Posture:** responsive-both — buyers arrive from Instagram on phones and from search on both
  phones and desktops, so every screen is designed for both widths, not derived from one.
- **Breakpoints / device classes:** phone 375 px (Playwright mobile preset) and desktop from the
  Tailwind `md` breakpoint (768 px) up; content is capped at `max-w-6xl`
  (`src/features/catalog/product-page.tsx:53`).

## Design tool

- **Tool:** figma — the owner of the look chose Figma for screen mock-ups; screens reference
  frames by node id.
- **Library location:** the Figma file in `figma_file` (frontmatter). Its variables mirror the
  tokens in `src/app/globals.css`; the code stays the source of truth when the two differ.

## Token source

All tokens are CSS variables in the Tailwind 4 `@theme` block — `src/app/globals.css:9`. Tailwind's
default palette is reset (`--color-*: initial`), so only the colours below exist as utilities.
Components use **role tokens only**; the palette names exist so the roles can point at them
(ADR-0003 of `visual-identity`). Contrast of every pair in use is a unit test
(`src/lib/brand-tokens.test.ts`); raw colour or typeface values outside `globals.css`,
`fonts.ts` and `brand-logo.tsx` fail the same test file.

- **Brand palette:** `--color-terracotta` (#8C1F02), `--color-cream` (#FFF4C5), `--color-white`
  (#FFFFFF) — `src/app/globals.css:14`.
- **Helper shades:** `--color-terracotta-dark` (hover only), `--color-brown-ink` (long text),
  `--color-brown-muted` (muted text), `--color-brown-line` (button and label outlines, ≥ 3:1 on
  white and cream).
- **Role tokens** (`src/app/globals.css:25`):

  | Role token | Points at | What it is for |
  |---|---|---|
  | `--color-background` | white | the page background |
  | `--color-foreground` | brown-ink | long text |
  | `--color-primary` | terracotta | header and footer bar, headings, prices, main buttons |
  | `--color-primary-foreground` | cream | text and logo on terracotta |
  | `--color-primary-hover` | terracotta-dark | hover of terracotta surfaces only |
  | `--color-highlight` | cream | highlighted blocks (the Direct handoff) |
  | `--color-highlight-foreground` | brown-ink | text on a highlighted block |
  | `--color-muted` | cream | quiet surfaces (photo letterbox, muted badge) |
  | `--color-muted-foreground` | brown-muted | secondary text on white or cream |
  | `--color-border` | brown-line | outlines of buttons, labels and blocks |

- **Spacing / sizing:** Tailwind's default spacing scale; radius token `--radius-lg` —
  `src/app/globals.css:36`. Touch targets are at least 44 px (`min-h-11`,
  `src/components/ui/button.tsx:9`).
- **Typography:** `--font-serif` for headings and prices — Cormorant Garamond 600;
  `--font-sans` for body text — Montserrat 400, 500 for emphasis, 300 only for large
  capital-letter captions (`src/app/globals.css:38`). Both are self-hosted Latin + Cyrillic woff2
  subsets fed through `next/font/local` (`src/app/fonts.ts`, `src/app/fonts/`, OFL), with a
  size-matched fallback and `font-display: swap`. Full-height figures everywhere through
  `font-variant-numeric: lining-nums`, set once on the body (`src/app/globals.css:46`).
- **Figma:** the Figma variables mirror `src/app/globals.css`; update them whenever it changes
  (the code wins when the two differ).

## Component inventory

| Component | Source (`file:line` / node / URL) | States it supports | Notes |
|---|---|---|---|
| Button | `src/components/ui/button.tsx:21` | default / outline · hover · focus-visible · disabled | `<button>`; min height 44 px |
| ButtonLink | `src/components/ui/button.tsx:31` | default / outline · hover · focus-visible | the same look on an `<a>` (external links such as Direct) |
| Badge | `src/components/ui/badge.tsx:14` | default / secondary / muted | availability label: in stock / made to order / sold out |
| ProductPhoto | `src/features/catalog/product-page.tsx:58` | main (priority, capped at `max-h-56` on phones and `md:max-h-144` on desktop, `object-contain`) / further photos | `ExportedImage` from `next-image-export-optimizer`; alt text required |
| DirectHandoff | `src/features/catalog/components/direct-handoff.tsx:43` | buy / order / sold-out · copied · copy refused | the only client island; message, Direct link, copy button, status line |
| ProductPage | `src/features/catalog/product-page.tsx:29` | in stock / made to order / sold out | two columns from `md` up; on phones main photo → name and price → further photos |
| BrandLogo | `src/components/brand-logo.tsx:36` | wordmark (inline SVG, `currentColor`) / text fallback (brand name in `font-serif`) | props `{ name }`; fixed `h-10 w-44` box in both states; rendered by `SiteHeader` |
| SiteHeader | `src/components/site-header.tsx:29` | default · focus-visible | props `brandName`, `homeHref`, `HomeLink?`, `instagramHandle`, `instagramLabel`, `profileLabel`; terracotta `h-16` bar on one line; rendered by `src/app/[locale]/layout.tsx` and `src/app/not-found.tsx` |
| SiteFooter | `src/components/site-footer.tsx:19` | one language block / two (site-wide 404) | props `brandName`, `instagramHandle`, `profileLabel`, `blocks: { lang, delivery, home? }[]`; rendered by the same two files |

The LanguageSwitcher and the Card and Sheet primitives that `architecture-map.md` §Frontend lists
do not exist in code yet; step 5 (language switcher) adds the switcher and registers it here.

## Interaction & writing conventions

- **Errors:** inline, next to the action that failed, in a polite live region (the copy fallback in `DirectHandoff`). Content errors never reach visitors: the publication gate stops them at build time.
- **Empty states:** leave the element out entirely, with no placeholder or empty row (product-page spec, «Empty optional details»).
- **Loading:** none. Every page is static HTML rendered at build time, and the main photo loads with priority.
- **Validation:** no visitor forms. The owner's content is validated at build time (`npm run validate`), with reasons in plain Ukrainian.
- **Microcopy tone:** warm and plain, «ви» form, as a craftsperson talks to a buyer. Every string comes from `messages/{uk,en}.json`.
