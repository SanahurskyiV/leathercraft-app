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
  (`src/features/catalog/product-page.tsx:52`).

## Design tool

- **Tool:** figma — the owner of the look chose Figma for screen mock-ups; screens reference
  frames by node id.
- **Library location:** the Figma file in `figma_file` (frontmatter). Its variables mirror the
  tokens in `src/app/globals.css`; the code stays the source of truth when the two differ.

## Token source

- **Colors:** CSS variables in the Tailwind 4 `@theme` block — `src/app/globals.css:4`
  (`--color-background`, `--color-foreground`, `--color-muted`, `--color-muted-foreground`,
  `--color-primary`, `--color-primary-foreground`, `--color-border`). Placeholder values until
  roadmap step 9 sets the brand palette.
- **Spacing / sizing:** Tailwind's default spacing scale; radius token `--radius-lg` —
  `src/app/globals.css:12`. Touch targets are at least 44 px (`min-h-11`,
  `src/components/ui/button.tsx:9`).
- **Typography:** `--font-sans` for body text and `--font-serif` for headings —
  `src/app/globals.css:13`. System font stacks until step 9 picks the brand fonts.

## Component inventory

| Component | Source (`file:line` / node / URL) | States it supports | Notes |
|---|---|---|---|
| Button | `src/components/ui/button.tsx:21` | default / outline · hover · focus-visible · disabled | `<button>`; min height 44 px |
| ButtonLink | `src/components/ui/button.tsx:31` | default / outline · hover · focus-visible | the same look on an `<a>` (external links such as Direct) |
| Badge | `src/components/ui/badge.tsx:14` | default / secondary / muted | availability label: in stock / made to order / sold out |
| ProductPhoto | `src/features/catalog/product-page.tsx:55` | main (priority) / further photos | `ExportedImage` from `next-image-export-optimizer`; alt text required |
| DirectHandoff | `src/features/catalog/components/direct-handoff.tsx:43` | buy / order / sold-out · copied · copy refused | the only client island; message, Direct link, copy button, status line |
| ProductPage | `src/features/catalog/product-page.tsx:29` | in stock / made to order / sold out | two columns from `md` up, one column on phones |

Shared layout (Header, Footer, LanguageSwitcher) and the Card and Sheet primitives that
`architecture-map.md` §Frontend lists do not exist in code yet. Step 9 (header, footer) and
step 5 (language switcher) add them and register them here.

## Interaction & writing conventions

- **Errors:** inline, next to the action that failed, in a polite live region (the copy fallback in `DirectHandoff`). Content errors never reach visitors: the publication gate stops them at build time.
- **Empty states:** leave the element out entirely, with no placeholder or empty row (product-page spec, «Empty optional details»).
- **Loading:** none. Every page is static HTML rendered at build time, and the main photo loads with priority.
- **Validation:** no visitor forms. The owner's content is validated at build time (`npm run validate`), with reasons in plain Ukrainian.
- **Microcopy tone:** warm and plain, «ви» form, as a craftsperson talks to a buyer. Every string comes from `messages/{uk,en}.json`.
