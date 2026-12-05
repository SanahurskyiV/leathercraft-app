---
status: approved
feature_size: "S"
updated_at: "2026-12-04"
---

# UX flows — visual-identity

> User flows for every UI-touching §4 user story, produced by `ux-flows` (after `clarify`, before
> `design`) and read by `design` (evidence for the target-surface + UI-architecture decisions),
> `sequences` (UI-driven flows align on SCR ids), `screens` (details every inventory row) and
> `plan-tests` (the e2e-through-UI paths). **Always markdown + mermaid `flowchart`**, whatever the
> design tool — this artifact is flow-altitude, not visual design.

## Platform decisions

- **Posture:** responsive-both, per `docs/design-system.md`. Every flow runs the same on a phone screen 375 by 667 and a computer screen 1280 by 800 (spec AC-02).
- **Shared frame, not new screens:** the header and footer are part of every screen, not screens of their own. The flows show the moves they add: the logo back to the home page, and the Instagram profile from the header and the footer.
- **No navigation to pages that don't exist yet:** until roadmap steps 3–5, the header carries only the logo and the Instagram profile (spec AC-03, §3). The flows add catalog, delivery and language moves when those steps ship.
- **Slow or failed brand assets are a state of the same screen,** not a different screen. Text shows at once in a matched fallback typeface, the brand typefaces always replace it, and the brand name stands in for the logo until the image arrives (spec AC-04).
- **External screens** (a search result, a shared link in Instagram, the Instagram profile, Instagram Direct) are entry and exit points only. Their behaviour isn't ours to specify.

## Screen inventory

| ID | Screen | Purpose | Entry | Exit |
|---|---|---|---|---|
| SCR-01 | Product page | One product in the brand look, inside the shared header and footer | SCR-05, SCR-06, a typed address | SCR-04, SCR-07, SCR-08 |
| SCR-02 | Page not found (site-wide) | The branded view for a hidden or unknown address, in both languages | A hidden product's address, any unknown address | SCR-04, SCR-07 |
| SCR-03 | Page not found (per language) | The same branded view inside one language section | An unknown address within a language section, where the site itself answers | SCR-04, SCR-07 |
| SCR-04 | Home page | The current home page, now inside the shared header and footer | The logo in the header on any screen, the home link on SCR-02 / SCR-03 | SCR-07 |
| SCR-05 | Search result (external) | Where a search visitor sees the product before opening it | A search engine query | SCR-01 |
| SCR-06 | Shared link in Instagram (external) | Where a social follower taps a link to a product | A post, story or Direct message | SCR-01 |
| SCR-07 | Instagram profile (external) | The brand's single profile from the site settings | The Instagram link in the header or the footer | Outside the site |
| SCR-08 | Instagram Direct (external) | The conversation where the purchase happens | The Direct handoff on SCR-01 | Outside the site |

## Flows

### Flow: US-01 — Recognise the brand from Instagram

```mermaid
flowchart TD
    A[SCR-06 Shared link in Instagram] -->|taps the link| B[SCR-01 Product page]
    B --> C{Brand typefaces and logo arrived?}
    C -->|yes| D[SCR-01 terracotta header with cream logo, white page, terracotta headings and price]
    C -->|typefaces still loading| E[SCR-01 text in matched fallback typeface]
    E -->|typefaces arrive| D
    C -->|logo image slow or failed| F[SCR-01 brand name as text in the logo area]
    F -->|image arrives| D
    D -->|chooses the Direct handoff| G[SCR-08 Instagram Direct]
    D -->|taps the logo| H[SCR-04 Home page]
```

A social follower taps a product link inside Instagram and lands on the product page. If the
brand typefaces and the logo are already there, the follower sees the terracotta header with the
cream logo, the white page, and terracotta headings and price, and recognises the brand. If the
typefaces are still loading, the text is readable at once in a fallback typeface of the same size,
and the brand typefaces replace it when they arrive. If the logo image is slow or fails, the brand
name shows as text in the logo area, and the image takes its place when it arrives. From the
branded page the follower either uses the Direct handoff and moves to Instagram Direct, or taps the
logo and goes to the home page.

### Flow: US-02 — See a leather workshop at first glance

```mermaid
flowchart TD
    A[SCR-05 Search result] -->|opens the product| B[SCR-01 Product page, first screen]
    B --> C{Phone or computer}
    C -->|phone 375 by 667| D[SCR-01 logo, whole main photo, name and price before scrolling, header on one line]
    C -->|computer 1280 by 800| D
    D -->|scrolls for details| E[SCR-01 description, details and Direct handoff]
    E -->|chooses the Direct handoff| F[SCR-08 Instagram Direct]
```

A search visitor opens the product from a search result. On a phone or on a computer, the first
screen shows the logo, the whole main photo, the product name and its price before any scrolling.
The header stays on one line and the page never scrolls sideways. The visitor scrolls on for the
description, the details and the Direct handoff, and may move to Instagram Direct from there.

### Flow: US-03 — Read product details comfortably

```mermaid
flowchart TD
    A[SCR-01 Product page] -->|reads the name| B{Long name or letters such as ї, є, ґ?}
    B -->|yes| C[SCR-01 name wraps inside the layout, every letter in the same typeface]
    B -->|no| D[SCR-01 name on its line]
    C --> E[SCR-01 price, dimensions and lead time in full-height figures]
    D --> E
    E -->|reads the labels and buttons| F[SCR-01 every text and outline readable on its brand colour]
    F -->|chooses the Direct handoff| G[SCR-08 Instagram Direct]
```

A visitor reads a product page. A long name, or one with Ukrainian letters such as ї, є and ґ,
wraps inside the layout, and every letter appears in the same typeface. The price, dimensions and
lead time use full-height figures, so «1 800 грн» or «11 × 9 см» can't be misread. Labels, buttons
and the outline of the copy button stay readable on their brand colour. The visitor then uses the
Direct handoff as before.

### Flow: US-04 — Find the brand from any page

```mermaid
flowchart TD
    A{Visitor is on} -->|a product| B[SCR-01 Product page]
    A -->|the home page| C[SCR-04 Home page]
    A -->|a missing page| D[SCR-02 Page not found]
    B --> E[Shared header: logo and Instagram profile]
    C --> E
    D --> E
    B --> F[Shared footer: brand name, Instagram profile, delivery note]
    C --> F
    D --> F
    E -->|taps the logo| C
    E -->|taps the Instagram profile| G[SCR-07 Instagram profile]
    F -->|taps the Instagram profile| G
```

Wherever the visitor is — a product, the home page or a missing page — the same header and
footer frame it. Tapping the logo in the header always leads to the home page. The Instagram
profile in the header and the one in the footer are the same single profile from the site
settings, and both open it. The footer also shows the brand name and the delivery note already
used on product pages. Neither the header nor the footer offers a link to a page that doesn't
exist yet.

### Flow: US-05 — Wrong links stay on-brand

```mermaid
flowchart TD
    A[Visitor opens an address] --> B{Published page at this address?}
    B -->|yes| C[SCR-01 Product page]
    B -->|no: hidden product or unknown address| D{Inside a language section and answered by the site itself?}
    D -->|no| E[SCR-02 Page not found, site-wide, both languages]
    D -->|yes| F[SCR-03 Page not found, per language]
    E -->|taps the logo| G[SCR-04 Home page, Ukrainian]
    E -->|chooses home in Ukrainian or English| G
    F -->|taps the logo or the home link| G
    E -->|taps the Instagram profile| H[SCR-07 Instagram profile]
    F -->|taps the Instagram profile| H
```

A visitor opens an address. If a published page lives there, it opens as usual. If the address
belongs to a hidden product or doesn't exist, the visitor gets a branded "page not found" view. In
the site-wide view, the one a hidden product's address reaches, the logo leads to the Ukrainian
home page, there are home links in both languages, and the footer gives the Instagram profile and
the delivery note in both languages. The per-language view looks the same within one language.
Neither view names or hints at the hidden product.

## Out of scope

- **US-06 — Build later pages in the same look** (developer). It describes how pages are built,
  not a visitor's movement, so it has no flow. Its AC-08 is checked in code (`plan-tests`).

## AC coverage

| AC | Shown by | Notes |
|---|---|---|
| AC-01 | Flow US-01 → node D | the branded look after a shared link |
| AC-02 | Flow US-02 → node D (both branches) | first screen on phone and computer |
| AC-03 | Flow US-04 → nodes E, F and their exits | header and footer on every screen, no dead links |
| AC-04 | Flow US-01 → branches E and F | slow typefaces and slow or failed logo |
| AC-05 | Flow US-05 → branches E and F | hidden or unknown address, both "page not found" views |
| AC-06 | Flow US-03 → nodes E, F | full-height figures, contrast of text and outlines |
| AC-07 | Flow US-03 → branch C; Flow US-04 → SCR-07 exits | glyphs and wrapping; the single Instagram profile |
| AC-08 | N/A: developer-facing, no visitor flow | checked in code by `plan-tests` |
