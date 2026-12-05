# Epic — visual-identity

> **Spec:** [spec.md](../spec.md) · **Design:** [sad.md](../sad.md) · **Data model:** [data-model.md](../data-model.md) (no schema change) · **API:** none (no contract change) · **UX flows:** [ux-flows.md](../ux-flows.md) · **ADRs:** [adr/](../adr/)

## Goal

Apply the identity the brand already uses on Instagram — terracotta, cream and white, Cormorant Garamond headings, Montserrat body text, the owner's wordmark — through shared tokens and one header and footer on every page, both "page not found" views included. A social follower recognises the brand, a search visitor sees a leather workshop on the first screen, and every later page type inherits the look with no restyling (spec §2).

## Scope

- **In:** `src/app/globals.css` (palette + role tokens), `src/app/fonts.ts` + committed woff2 files, `src/components/` (`BrandLogo`, `SiteHeader`, `SiteFooter`, `ui/` primitives), `src/app/[locale]/layout.tsx` and both not-found views, the product page restyle, the `Site` message namespace, brand tests (contrast, raw-value guard, font files, budget), e2e for the frame and the first screen, Lighthouse per-URL budgets, the design canon.
- **Out:** a new identity or palette, catalog/category/delivery pages, the language switcher, a dark theme (spec §3).

## Task map

```mermaid
flowchart LR
    T1[T1 brand tokens + tests] --> T2[T2 brand fonts]
    T3[T3 budget check] --> T2
    T1 --> T4[T4 BrandLogo]
    T1 --> T8[T8 product page restyle]
    T1 --> T5[T5 SiteHeader + SiteFooter]
    T4 --> T5
    T4 --> T12[T12 owner wordmark]
    T1 --> T13[T13 design canon]
    T5 --> T13
    T2 --> T6[T6 locale layout frame]
    T5 --> T6
    T2 --> T7[T7 site-wide 404 frame]
    T5 --> T7
    T6 --> T9[T9 e2e frame + 404]
    T7 --> T9
    T6 --> T10[T10 e2e first screen]
    T8 --> T10
    T3 --> T11[T11 CI budgets]
    T7 --> T11
```

**Waves:** 1 — T1, T3 · 2 — T2, T4, T8 · 3 — T5, T12 · 4 — T6, T7, T13 · 5 — T9, T10, T11.
**Lanes (serialized by shared files):** `globals.css` T1 → T2 · `brand-logo.tsx` T4 → T12 · `product-page.tsx` T8 → T5.
**External blocker:** T12 waits for the owner's outlined SVG (spec §8 OQ 1); everything else can be built with the brand-name text fallback.

## Tasks

See [tracker.md](./tracker.md) for status. Machine contract: [tasks.json](../tasks.json).

| # | Task | Layer | Blocked by | DoD (short) |
|---|---|---|---|---|
| T1 | [Brand palette and role tokens, contrast + raw-value tests](./brand-tokens.md) | ui | — | contrast over the spec §6 pairs and the raw-value guard pass; default palette reset |
| T2 | [Self-host the brand fonts with a font-file check](./brand-fonts.md) | ui | T1, T3 | glyph + `lnum` check passes; fonts under `/_next/static/media/`; budget passes |
| T3 | [Fonts-plus-logo budget check](./brand-budget-check.md) | tests | — | `check:brand-budget` sums fonts + inline logo, fails over 150 KB |
| T4 | [BrandLogo with text fallback](./brand-logo.md) | ui | T1 | both render states pass in a fixed-size box |
| T5 | [Site namespace, SiteHeader, SiteFooter](./site-frame-components.md) | ui | T1, T4 | frame render tests pass; one handle, no dead links |
| T6 | [Frame and fonts in the locale layout](./locale-layout-frame.md) | wiring | T2, T5 | every `/uk/` and `/en/` page builds inside the frame |
| T7 | [Frame in the site-wide 404](./global-not-found-frame.md) | wiring | T2, T5 | `out/404.html` has the frame, both notes, the handle |
| T8 | [Product page and primitives restyle](./product-page-restyle.md) | ui | T1 | role tokens only; existing e2e green; photo capped on phones |
| T9 | [e2e: frame everywhere, single handle, both 404s](./site-frame-e2e.md) | tests | T6, T7 | new spec passes on `out/` |
| T10 | [e2e: first screen, delayed fonts, long names](./first-screen-e2e.md) | tests | T6, T8 | both sizes pass; CLS ≤ 0.1 with fonts delayed |
| T11 | [Lighthouse per-URL budgets + brand budget in CI](./ci-lighthouse-budgets.md) | wiring | T3, T7 | `assertMatrix` on both URLs; budget step in CI |
| T12 | [The owner's outlined wordmark](./owner-wordmark.md) | ui | T4 | real wordmark in the build, budget passes, owner confirms |
| T13 | [Design canon update](./design-canon-update.md) | docs | T1, T5 | tokens and new components listed with real names |

## Risks / Hard rules

- **No third party at page view:** fonts are self-hosted; no font CDN link anywhere (spec §6.1).
- **No raw colour or typeface outside the allow-list** (`globals.css`, `fonts.ts`, `brand-logo.tsx`): enforced by T1's guard (ADR-0003, AC-08).
- **One Instagram handle**, only from `content/site.json` via `getSiteSettings` (AC-07, sad §8).
- **Hidden products leave no trace** on either 404 view (AC-05, sad §8).
- **Budgets:** fonts + logo ≤ 150 KB, first view ≤ 500 KB, LCP ≤ 2.9 s on the product page and ≤ 2.5 s on the 404 (spec §6, revised 2026-12-05), CLS ≤ 0.1, accessibility ≥ 95 (spec §6).
- **The commercial logo typeface is never embedded;** the wordmark is outlined paths only (spec §6.1, ADR-0002).
- **`sdd:implement` blocker:** spec §8 OQ 1 (the owner's SVG) gates T12 and the full pass of AC-01/AC-02/AC-03.
