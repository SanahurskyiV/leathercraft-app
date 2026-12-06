---
status: Living
tool: code-only
figma_file: ""
pen_file: ""
updated_at: "2026-12-05"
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

- **Tool:** code-only — the design is made directly in code and reviewed on the built site in the
  browser (warm-sand, 2026-12-05). The Figma file listed earlier was never drawn in and is dropped;
  a mock-up, when one is needed, is a throwaway HTML sketch.
- **Library location:** the code itself — tokens in `src/app/globals.css`, primitives in
  `src/components/ui/`, composed components in `src/features/*/components/`.

## Token source

All tokens are CSS variables in the Tailwind 4 `@theme` block — `src/app/globals.css:9`. Tailwind's
default palette is reset (`--color-*: initial`), so only the colours below exist as utilities.
Components use **role tokens only**; the palette names exist so the roles can point at them
(ADR-0003 of `visual-identity`). Contrast of every pair in use is a unit test
(`src/lib/brand-tokens.test.ts`); raw colour or typeface values outside `globals.css`,
`fonts.ts` and `brand-logo.tsx` fail the same test file.

- **Brand palette** (direction B «Warm sand» with the logo's oxblood; warm-sand ADR-0005):
  `--color-white` (#FFFFFF, page), `--color-linen` (#EFE7DC, light surfaces), `--color-sand`
  (#D9C7B0, photo plates and hairlines), `--color-oxblood` (#6B1E1A, the main colour: headings,
  buttons, footer), `--color-ink` (#2A1F18, body text). The owner's revision of 2026-12-05 made
  the page white and the oxblood the main colour, and cut the home rail down to one colour.
- **Helper shades:** `--color-ink-muted` (secondary
  text), `--color-oxblood-dark` (hover of oxblood only), `--color-line` (outlines, ≥ 3:1 on linen
  and sand).
- **Role tokens:**

  | Role token | Points at | What it is for |
  |---|---|---|
  | `--color-background` | white | the page, the header |
  | `--color-foreground` | ink | body text (headings use `text-accent`) |
  | `--color-primary` | oxblood | the pill button, the footer, the active category, the default badge |
  | `--color-primary-foreground` | white | text on oxblood |
  | `--color-primary-muted-foreground` | sand | secondary text in the footer |
  | `--color-primary-hover` | oxblood-dark | hover of the oxblood button only |
  | `--color-accent` | oxblood | page headings, the home rail text, prices, the Direct strip |
  | `--color-accent-foreground` | white | text on the oxblood strip |
  | `--color-accent-hover` | oxblood-dark | hover of the oxblood strip only |
  | `--color-highlight` | linen | highlighted blocks (the Direct handoff, the empty note) |
  | `--color-highlight-foreground` | ink | text on a highlighted block |
  | `--color-muted` | sand | photo plates, the muted badge |
  | `--color-muted-foreground` | ink-muted | secondary text on white, linen or sand |
  | `--color-border` | line | outlines of buttons, labels and step numbers |
  | `--color-divider` | sand | decorative hairlines (header, section rules) |

- **Spacing / sizing:** Tailwind's default spacing scale; radius token `--radius-lg` —
  `src/app/globals.css:36`. Touch targets are at least 44 px (`min-h-11`,
  `src/components/ui/button.tsx:9`).
- **Typography:** `--font-serif` for headings, names and prices — Playfair Display 500
  ("Pundyk Display" inside the subset files); `--font-serif-italic` (with the `italic` utility)
  for the italic lines (the hero's second line, the English line of the site-wide 404) —
  Playfair Display Italic 400 as a 3.5 KB headline subset of exactly those lines' glyphs, never
  preloaded; a new italic line means re-subsetting the file (brand-fonts.test.ts guards it);
  `--font-sans` for text — Inter 400, 500 for emphasis. Labels and the header links are 11–12 px
  Inter, uppercase, letter-spaced (`tracking-[0.14em]`–`[0.16em]`). Self-hosted Latin + Cyrillic
  woff2 subsets through `next/font/local` (`src/app/fonts.ts`, `src/app/fonts/`, OFL), with a
  size-matched fallback and `font-display: swap`. Full-height figures through
  `font-variant-numeric: lining-nums`, set once on the body.
- **Shape:** pills (`rounded-full`) for buttons, badges and category links; photos and blocks
  nearly square-cornered (`rounded-sm`); photos portrait 4:5 in listings.

## Component inventory

| Component | Source (`file:line` / node / URL) | States it supports | Notes |
|---|---|---|---|
| Button | `src/components/ui/button.tsx` | default (ink pill) / outline (line pill) · hover · focus-visible · disabled | `<button>`; min height 44 px; `buttonClasses()` styles locale links as buttons |
| ButtonLink | `src/components/ui/button.tsx:31` | default / outline · hover · focus-visible | the same look on an `<a>` (external links such as Direct) |
| Badge | `src/components/ui/badge.tsx` | default (ink) / secondary (outline, oxblood text) / muted (sand) | uppercase availability label: in stock / made to order / sold out; on the card photo's corner |
| ProductPhoto | `src/features/catalog/product-page.tsx:58` | main (priority, capped at `max-h-56` on phones and `md:max-h-144` on desktop, `object-contain`) / further photos | `ExportedImage` from `next-image-export-optimizer`; alt text required |
| DirectHandoff | `src/features/catalog/components/direct-handoff.tsx:43` | buy / order / sold-out · copied · copy refused | the only client island; message, Direct link, copy button, status line |
| ProductPage | `src/features/catalog/product-page.tsx:29` | in stock / made to order / sold out | two columns from `md` up; on phones main photo → name and price → further photos |
| BrandLogo | `src/components/brand-logo.tsx:36` | wordmark (inline SVG, `currentColor`) / text fallback (brand name in `font-serif`) | props `{ name }`; fixed `h-10 w-44` box in both states; rendered by `SiteHeader` |
| SiteHeader | `src/components/site-header.tsx:29` | default · focus-visible | props `brandName`, `homeHref`, `HomeLink?`, `instagramHandle`, `instagramLabel`, `profileLabel`; light `h-16` bar on linen with a sand hairline, on one line; rendered by `src/app/[locale]/layout.tsx` and `src/app/not-found.tsx` |
| HomeView | `src/features/catalog/components/home-view.tsx` | with / without the selection | the Aveon-style hero (rail + photo with headline), category tiles, numbered steps, oxblood Direct strip, selection |
| SiteFooter | `src/components/site-footer.tsx:19` | one language block / two (site-wide 404) | props `brandName`, `instagramHandle`, `profileLabel`, `blocks: { lang, delivery, home? }[]`; rendered by the same two files |

The LanguageSwitcher and the Card and Sheet primitives that `architecture-map.md` §Frontend lists
do not exist in code yet; step 5 (language switcher) adds the switcher and registers it here.

## Interaction & writing conventions

- **Errors:** inline, next to the action that failed, in a polite live region (the copy fallback in `DirectHandoff`). Content errors never reach visitors: the publication gate stops them at build time.
- **Empty states:** leave the element out entirely, with no placeholder or empty row (product-page spec, «Empty optional details»).
- **Loading:** none. Every page is static HTML rendered at build time, and the main photo loads with priority.
- **Validation:** no visitor forms. The owner's content is validated at build time (`npm run validate`), with reasons in plain Ukrainian.
- **Microcopy tone:** warm and plain, «ви» form, as a craftsperson talks to a buyer. Every string comes from `messages/{uk,en}.json`.
