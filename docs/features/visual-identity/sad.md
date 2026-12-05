---
status: Draft
owner: "developer (Architect / Tech Lead)"
reviewers: ["Tech Lead"]
updated_at: "2026-12-04"
feature_size: "S"
target_surfaces: [web-frontend]  # filled in §4 — subset of: backend-service | web-frontend | mobile-app | desktop-app | cli | worker | library-sdk. Read (never re-derived) by api/sequences/tasks/plan-tests/review → _shared/surfaces.md
---

# Software Architecture Document — visual-identity

> **Inputs:** [spec](./spec.md) · [ux-flows](./ux-flows.md) · [glossary](../../../CONTEXT.md) · [design system](../../design-system.md) · [architecture map](../../architecture-map.md) · repo ADRs [0001](../../adr/0001-use-nextjs-static-export-with-typescript.md)–[0004](../../adr/0004-use-locale-prefixed-urls-with-next-intl.md) · [product-page SAD](../product-page/sad.md)

## 1. Introduction and goals

**Intent.** The site applies the identity the brand already uses on Instagram, so that a social follower recognises the brand the moment a page opens and a search visitor understands from the first screen that this is a handmade leather workshop (spec §2). The feature adds the brand palette and typefaces as shared tokens, the owner's logo, one header and one footer framing every page (including both "page not found" views), and nothing else. The business owner reviews the result as her brand, and every later page type (catalog, delivery, English) inherits the look without restyling (spec US-06).

**Top-3 quality goals (1-liners; full scenarios in §10):**

1. **Brand assets stay within the page-speed budget.** The fonts and the logo add at most 150 KB to the first view, and the product page keeps ≤ 500 KB and LCP ≤ 2.9 s on mobile (raised from 2.5 s on 2026-12-05, revised at review the same day, spec §6).
2. **Stable, readable first paint on a slow connection.** Text shows at once in a size-matched fallback, the brand typefaces always replace it, and nothing moves beyond CLS ≤ 0.1.
3. **One source of brand truth.** Every colour and typeface on every page comes from the shared tokens and the shared frame, every colour pair in use meets its contrast floor, and the Instagram profile is always the single one from the site settings.

**Stakeholders.**

| Role | Interest | Sign-off owner? |
|---|---|---|
| Social follower | Recognises the Instagram brand on a shared link | No |
| Search visitor | Sees the brand, the product and its price on the first screen | No |
| Visitor | Reads names, prices and sizes comfortably; reaches the brand from any page | No |
| Business owner | Accepts the look as her brand; a hidden product never leaks through a wrong link | No (reviews the look locally; consulted on §10/§11 via the developer) |
| Developer | Builds later pages on the shared frame and tokens; acts as Architect / Tech Lead | Yes |

## 2. Constraints

**Technical.**
- TypeScript (strict) on Node.js 26 LTS, npm (repo ADR-0001).
- Next.js 16.5 App Router with `output: 'export'` and `trailingSlash: true`. Every page, both "page not found" views included, is prebuilt static HTML; there is no server runtime, middleware or request-time code (ADR-0001).
- next-intl 4.16, locales `uk` (default) and `en`. The site-wide "page not found" view (`src/app/not-found.tsx`, exported as `out/404.html`) sits outside the `[locale]` segment and cannot use next-intl; it is the documented bilingual exception to the translation rule (CLAUDE.md, ADR-0004).
- Tailwind CSS 4.3 with tokens as CSS variables in the `@theme` block of `src/app/globals.css`; shadcn/ui-style primitives in `src/components/ui/`. No CSS-in-JS, no CSS modules.
- Images through next-image-export-optimizer (WebP variants at build time). Hosting on Cloudflare Site, free plan; `public/_headers` already caches `/_next/static/*` for a year as immutable (ADR-0003).
- CI runs lint → typecheck → test → publication gate → build → e2e → Lighthouse (`lighthouserc.json` before this feature: LCP ≤ 2500 ms, total bytes ≤ 512 000, accessibility ≥ 0.95, SEO score = 1, mobile form factor). The assertions apply to every collected URL unless split per URL.

**Organisational.**
- One developer, no deadline (idea brief §4). The business owner reviews the look locally at any time (spec §1).
- Running cost stays $0 per month: no paid font licence (spec §1 decision, architecture map guiding constraint).
- The owner's logo files do not exist yet (spec §8 OQ 1, blocks `sdd:implement`).

**Conventions.**
- [`CLAUDE.md`](../../../CLAUDE.md) and architecture map §Conventions: shared layout lives in `src/components/`, primitives in `src/components/ui/`; features never import each other's internals; only `src/lib/content/` reads `content/**`.
- Every user-facing string comes from `messages/{uk,en}.json` or localized content; `Link` from `@/i18n/navigation`, except in the bilingual global 404.
- [`docs/design-system.md`](../../design-system.md): responsive-both posture (phone 375 px, desktop from `md`), touch targets ≥ 44 px, tokens are the code source of truth and the Figma variables mirror them; new components are registered back into its inventory.

**Regulatory / external.**
- Licences: the logo's commercial typeface is never embedded; only the owner's exported logo is shown. The two web typefaces (Cormorant Garamond, Montserrat) are under the SIL Open Font License, which allows self-hosting and commercial use (spec §1, §6.1).
- Privacy: opening a page contacts no third party for fonts (spec §6.1). The constraint is about page view; where the font files come from at build time is the ADR-0001 choice. No personal data is touched.
- Accessibility: the contrast floors and the Lighthouse ≥ 95 score are spec §6 targets, not a legal regime.

## 3. Context and scope

The site is a static, bilingual catalog served as prebuilt files. This feature changes only how its pages look and what frames them: it introduces no new page type, no content type and no runtime behaviour. Visitors reach it from shared Instagram links and from search. The brand's Instagram is the only external system a visitor is sent to, and deliberately no third party is contacted to render the look: the typefaces and the logo are served by the site itself (spec §6.1).

<!-- brownfield: product-page shipped; tokens in src/app/globals.css are placeholders; no Header/Footer exist; two not-found views exist — the site-wide src/app/not-found.tsx (outside next-intl, bilingual inline, the one a hidden product's address reaches as out/404.html) and the per-locale src/app/[locale]/not-found.tsx; architecture-map.md reflects a531777, behind HEAD e8da03d, so the code was scanned directly -->

**External systems (in / out):**

| Actor or system | Type | Interaction |
|---|---|---|
| Social follower | Person | Opens a shared product link, usually on a phone |
| Search visitor | Person | Arrives from a search result on a phone or a computer |
| Business owner | Person | Reviews the restyled pages locally; hides products, whose addresses then reach "page not found" |
| Developer | Person | Adds later pages composed from the shared frame and tokens |
| Instagram | System (external) | The header, the footer and the Direct handoff link to the single profile from the site settings |
| Search engines | System (external) | Crawl the pages; the look must not cost page speed or accessibility |
| Cloudflare Site | System (external) | Serves the prebuilt HTML, fonts and logo, and the site-wide 404 for unknown and hidden addresses |
| Font CDNs | None (deliberate) | No third-party font host is contacted at page view (spec §6.1 abuse case) |

**C4 Context (L1):**

```mermaid
C4Context
    title visual-identity — System Context

    Person(follower, "Social follower", "Opens a shared link from Instagram")
    Person(searcher, "Search visitor", "Arrives from a search result")
    Person(owner, "Business owner", "Reviews the look, hides products")
    Person(developer, "Developer", "Adds later pages on the shared look")

    System(site, "Pundyk Leathercraft site", "Static bilingual catalog with the brand palette, typefaces, logo, header and footer")
    System_Ext(instagram, "Instagram", "The brand's single profile and Direct")
    System_Ext(search, "Search engines", "Crawl and rank the pages")
    System_Ext(hosting, "Cloudflare Pages", "Serves the static files and the site-wide 404")

    Rel(follower, site, "Opens a product page", "HTTPS")
    Rel(searcher, site, "Opens a product page", "HTTPS")
    Rel(owner, site, "Reviews pages and wrong links", "Browser")
    Rel(developer, site, "Composes new pages from the frame and tokens", "Code")
    Rel(search, site, "Crawls", "HTTPS")
    Rel(site, instagram, "Links header, footer and Direct handoff to the profile", "HTTPS link")
    Rel(hosting, site, "Serves pages, fonts, logo and 404", "HTTPS")
```

## 4. Solution strategy

**Target surface.** `[web-frontend]`, the single existing static site. The feature changes how its pages look and frames them. It adds no service, no worker and no contract (spec §3, ux-flows SCR-01–SCR-04).

**UI architecture (web-frontend).** No change. The site stays server-rendered at build time as a static export (repo ADR-0001), and every part of this feature is a server component. This feature adds no client island; the only one stays the Direct handoff. Kept inline: the alternatives are already excluded by repo ADR-0001.

**Top strategic choices (the seeds for ADRs):**

1. **Brand typefaces are committed files served by the site itself** ([ADR-0001](./adr/0001-self-host-the-brand-fonts-with-next-font-local.md)). Cormorant Garamond 600 and Montserrat 300/400/500 ship as Latin + Cyrillic woff2 files with `lnum` kept, loaded through next/font/local. This meets quality goals 1 and 2 by construction: preload, size-matched fallback, swap, hashed and immutable caching. No third party is contacted at build or at page view (§2 Regulatory).
2. **The wordmark is inline SVG markup** ([ADR-0002](./adr/0002-inline-the-wordmark-as-svg-markup.md)). It arrives with the HTML, so it cannot load late or fail, and it needs no client code (quality goal 2). The brand name in text is its accessible name and its fallback until the owner's files exist.
3. **Brand palette and role tokens are the only colour and typeface vocabulary** ([ADR-0003](./adr/0003-separate-brand-palette-and-role-tokens-and-reset-the-default-palette.md)). `@theme` holds the palette plus role tokens. Tailwind's default palette is reset, and tests guard against raw colour or typeface values and check every listed contrast pair (quality goal 3, AC-08).
4. **One prop-driven site frame** ([ADR-0004](./adr/0004-render-one-prop-driven-site-frame-in-both-not-found-views.md)). A single `SiteHeader` and `SiteFooter` are filled by the locale layout and by the bilingual site-wide 404. Every page, both "page not found" views included, shows the same frame (AC-03, AC-05, quality goal 3).

Each tactical decision in later sections traces to one of these seeds. Tactical decisions that *contradict* a strategic choice are red flags and go to §11.

## 5. Building block view

The repo's content-site style applies unchanged: route segments plus feature folders, imports one way (routes → features → `lib/content`), with no hexagonal layers. This feature extends existing modules and adds no new module. The frame and the logo join the shared layout in the `ui` module (`src/components/`), as CLAUDE.md places header and footer there. Tokens and fonts live with the app root that every layout imports. The routes module wires the frame in. `lib/content` only supplies the existing site settings.

**Internal decomposition:**

```
src/
├── app/
│   ├── globals.css            brand palette + role tokens + typeface tokens; Tailwind default palette reset (ADR-0003)
│   ├── fonts.ts               next/font/local declarations for both typefaces; imported by [locale]/layout.tsx and by not-found.tsx (ADR-0001)
│   ├── fonts/                 committed woff2 files (Latin + Cyrillic, lnum kept) + OFL.txt
│   ├── layout.tsx             pass-through root layout (no <html>), unchanged
│   ├── not-found.tsx          site-wide 404 with its own <html>: applies the font variables, imports messages/uk.json + en.json and site settings, renders the frame (ADR-0004)
│   └── [locale]/
│       ├── layout.tsx         applies the font variables, renders SiteHeader · children · SiteFooter
│       └── not-found.tsx      per-language 404, restyled, inherits the frame from the layout
├── components/
│   ├── site-header.tsx        presentational: logo area (fixed size) → home, Instagram profile link
│   ├── site-footer.tsx        presentational: brand name, Instagram profile, delivery note per language block
│   ├── brand-logo.tsx         inline SVG wordmark via currentColor, brand-name text fallback (ADR-0002)
│   └── ui/                    Button, Badge moved to role tokens
├── features/catalog/          ProductPage restyled with role tokens only (no new exports)
└── lib/
    └── brand-tokens.test.ts   contrast over the spec §6 pair list + raw-colour/typeface guard over src/
messages/{uk,en}.json          new shared "Site" namespace (brand name, profile label, delivery note, home link)
```

**C4 Container (L2):**

```mermaid
C4Container
    title visual-identity — Containers

    Person(visitor, "Visitor", "Social follower or search visitor")
    Person(developer, "Developer", "Adds later pages")

    Container_Boundary(site_b, "Pundyk Leathercraft site") {
        Container(site, "Static site", "Next.js 16 static export, Tailwind 4, next/font/local", "Prebuilt pages inside the shared site frame, styled only by the brand tokens, with self-hosted fonts and the inline logo")
    }

    ContainerDb(files, "Content and message files", "JSON in git", "content/site.json and messages/uk.json, messages/en.json")
    System_Ext(instagram, "Instagram", "The brand profile and Direct")
    System_Ext(hosting, "Cloudflare Pages", "Serves the static output and the site-wide 404")

    Rel(visitor, hosting, "Opens a page or a wrong address", "HTTPS")
    Rel(hosting, site, "Serves the prebuilt HTML, fonts and 404", "Static files")
    Rel(developer, site, "Adds a page under the locale layout", "Code")
    Rel(site, files, "Reads site settings and UI strings at build time", "fs, next-intl or direct import in the 404")
    Rel(site, instagram, "Header, footer and Direct handoff link to the single profile", "HTTPS link")
```

The single container is the one declared surface. Inside it, the modules from the tree above play these parts: routes (`src/app/`) render every page inside the site frame (`src/components/`); the frame and the pages are styled only through the brand tokens and fonts (`globals.css`, `fonts.ts`); and `src/lib/content/` supplies the site settings with the single Instagram profile.

## 6. Runtime view

Everything this feature renders is decided at build time. At page view the only runtime is the browser loading the static output, so the flows below are about delivery order, not about server calls.

**Critical flow 1: open a product page, brand fonts slow or missing (AC-01, AC-02, AC-04)**

```mermaid
sequenceDiagram
    actor Visitor
    participant Hosting as Cloudflare Pages
    participant Site as Static site
    Visitor->>Hosting: opens a shared or searched product link
    Hosting-->>Visitor: prebuilt product page with frame, tokens and inline logo
    Visitor->>Site: renders header, photo, name and price at once
    Note over Visitor,Site: text shows in the size-matched fallback, logo area has fixed size
    Visitor->>Site: requests the preloaded font files
    alt fonts arrive
        Site-->>Visitor: Cormorant Garamond and Montserrat
        Visitor->>Site: swaps to the brand typefaces within the layout-shift budget
    else fonts slow
        Site-->>Visitor: fonts arrive late
        Visitor->>Site: swaps whenever they arrive, header height unchanged
    else fonts fail
        Site-->>Visitor: no font files
        Visitor->>Site: keeps the fallback, everything stays readable
    end
    opt logo not available in the build
        Site-->>Visitor: brand name as text in the fixed logo area
    end
```

**Critical flow 2: a hidden or unknown address (AC-05)**

```mermaid
sequenceDiagram
    actor Visitor
    participant Hosting as Cloudflare Pages
    participant Site as Static site
    Visitor->>Hosting: opens a hidden product's or unknown address
    alt outside any generated page
        Hosting-->>Visitor: site-wide not-found view with status 404
        Note over Visitor,Hosting: same frame, logo to the Ukrainian home, home links and delivery notes in both languages
    else not-found rendered inside a language section
        Site-->>Visitor: per-language not-found view inside the locale layout
    end
    Visitor->>Site: follows the logo, a home link or the Instagram profile
```

The `sequences` stage covers every remaining AC (AC-03, AC-06, AC-07, AC-08) as branches or explicit N/A.

The flows below use the generic runtime vocabulary: `<service>` is the site build (the Next.js build plus its CI checks), `<data-store>` is the files the build reads (site settings, message files, brand tokens, font files), `<ui>` is the prebuilt page in the browser, `<external-system>` is Instagram and `<client>` is the developer. Nothing is written at page view, so these flows carry no persist step.

### US-03 — Read product details comfortably (AC-06, AC-07 glyphs)

```mermaid
sequenceDiagram
    autonumber
    actor U as #lt;user#gt; visitor
    participant UI as #lt;ui#gt; prebuilt page
    participant S as #lt;service#gt; site build
    participant D as #lt;data-store#gt; site files

    Note over S,D: Precondition: brand tokens and the prepared font files are committed
    S->>D: read the colour pairs in use and the font files
    D-->>S: token values, Latin and Cyrillic font files
    alt a listed pair is below its contrast floor
        S-->>S: fail the contrast test, no page is published
    else a font file lacks a used letter or full-height figures
        S-->>S: fail the font check, no page is published
    else every pair and font passes
        S->>UI: prebuild pages with lining figures set once on the body
    end
    U->>UI: reads name, price, dimensions, lead time, labels and buttons (SCR-01)
    UI-->>U: long names wrap inside the layout, every letter incl. ї, є, ґ in the brand typeface
    UI-->>U: numbers in full-height figures, text at least 4.5 to 1, outlines at least 3 to 1
    Note over U,UI: Postcondition: no price or size can be misread, no glyph is substituted
```

### US-04 — Find the brand from any page (AC-03, AC-07 profile)

```mermaid
sequenceDiagram
    autonumber
    actor U as #lt;user#gt; visitor
    participant UI as #lt;ui#gt; prebuilt page
    participant S as #lt;service#gt; site build
    participant D as #lt;data-store#gt; site files
    participant X as #lt;external-system#gt; Instagram

    Note over S,D: Precondition: site settings hold the single Instagram profile, both message files hold the Site strings
    S->>D: read site settings and the Site strings
    D-->>S: Instagram profile, brand name, delivery note, home link label
    alt settings or strings missing or invalid
        S-->>S: fail the build, no page is published
    else settings and strings valid
        S->>UI: prebuild every page inside the same header and footer
        Note over S,D: read-only at build time, nothing persisted
    end
    U->>UI: opens any page (SCR-01, SCR-02, SCR-03, SCR-04)
    UI-->>U: header with logo and Instagram profile, footer with brand name, profile and delivery note
    alt taps the logo
        UI-->>U: home page (SCR-04)
    else taps the Instagram profile in the header or the footer
        UI->>X: open the one profile from site settings
        X-->>U: brand profile (SCR-07)
    end
    Note over U,UI: Postcondition: the frame links only to pages that exist, every profile shown is the same one
```

### US-06 — Build later pages in the same look (AC-08)

```mermaid
sequenceDiagram
    autonumber
    participant Dev as #lt;client#gt; developer
    participant S as #lt;service#gt; site build
    participant D as #lt;data-store#gt; site files
    participant UI as #lt;ui#gt; prebuilt page
    actor U as #lt;user#gt; visitor

    Note over Dev,S: Precondition: shared tokens, fonts and the site frame exist
    Dev->>S: add a page under the locale layout
    S->>D: read brand tokens, fonts and frame building blocks
    D-->>S: role tokens, typeface tokens, header and footer
    S->>S: search the source for raw colour or typeface values
    alt raw colour or typeface found outside the allow-list
        S-->>Dev: guard test fails, the page is not published
    else only tokens and building blocks used
        S->>UI: prebuild the page inside the shared frame
        Note over S,D: read-only at build time, nothing persisted
        S-->>Dev: build passes
    end
    U->>UI: opens the new page
    UI-->>U: same header, footer, palette and typefaces as the product page
    Note over Dev,UI: Postcondition: the new page writes no colour or typeface of its own
```

**AC coverage (sequences, 2026-12-04).**

| Story / AC | Shown by |
|---|---|
| US-01 | Critical flow 1 |
| US-02 | Critical flow 1 |
| US-03 | Critical flow 1 (fallback branches), flow US-03 |
| US-04 | Flow US-04 |
| US-05 | Critical flow 2 |
| US-06 | Flow US-06 |
| AC-01 | Critical flow 1, happy path (frame, tokens and inline logo delivered with the page, fonts arrive) |
| AC-02 | Critical flow 1, first render of header, photo, name and price. The first-screen geometry at 375 by 667 and 1280 by 800 is a layout property checked by e2e, not a separate runtime step |
| AC-03 | Flow US-04, both branches (logo to home, profile to Instagram) and the postcondition (no link to a page that does not exist) |
| AC-04 | Critical flow 1, `alt` fonts slow / fonts fail and `opt` logo not available |
| AC-05 | Critical flow 2, both branches (site-wide and per-language not-found view) |
| AC-06 | Flow US-03, `alt` contrast pair below its floor, and full-height figures in the happy path |
| AC-07 | Flow US-03 (`alt` font file lacks a used letter, wrapping of long names) and flow US-04 (the one profile from site settings in header and footer). The Direct handoff reads the same setting (product-page SAD) |
| AC-08 | Flow US-06, `alt` raw colour or typeface outside the allow-list |

**Flags for later stages (not decided here).**

- Critical flows 1 and 2 predate this stage and name concrete participants (Cloudflare Pages, Static site). They are left as drawn. The flows above use the repo's `#lt;role#gt;` participant convention.
- No flow persists anything: every write in this feature is a committed file, so there is no entity, column or index for `data-model`.
- Flow US-03 shows a font check for used letters and full-height figures as a build gate. It is the §11 `lnum` mitigation, so `plan-tests` / `tasks` must make it a real test, or this branch has nothing behind it.
- Flow US-06's guard catches hard-coded colour and typeface values only. A page placed outside the locale layout would miss the frame without tripping it, so `plan-tests` should add an e2e assertion that every built page has the header and footer.

## 7. Deployment view

<!-- N/A: reuses existing deployment unit, no infra change -->

The output is still the static `out/` folder on Cloudflare Site, rebuilt on every push (repo ADR-0003). The font files are emitted by next/font under `/_next/static/media/` with hashed names, so the existing `public/_headers` rule (one-year immutable cache) already covers them. The logo is inline in the HTML, so it follows the HTML's revalidate-on-every-request rule. `public/_headers`, `public/_redirects` and the build command do not change. The only CI change is that `lighthouserc.json` also collects the site-wide "page not found" view (§10 QG-1), with the assertions split per URL (`assertMatrix`): LCP (2.9 s on the product page, 2.5 s on the 404; spec §6), weight, layout shift and accessibility on both pages, the SEO score of 1 on the product page only (§11).

## 8. Crosscutting concepts

| Concept | Convention | Where defined |
|---|---|---|
| Design tokens | Components use only role tokens; the palette names the brand colours and helper shades; Tailwind's default colours are reset; no hex, `rgb()`, `oklch()`, arbitrary colour utility or inline colour or font style outside `globals.css` | ADR-0003, `src/app/globals.css` |
| Typography | Headings `--font-serif` (Cormorant Garamond 600), body `--font-sans` (Montserrat 400, 500 for emphasis, 300 only for large capital-letter captions); full-height figures everywhere through `font-variant-numeric: lining-nums` set once on the body | Spec §1, ADR-0001, `globals.css` |
| Font loading | Self-hosted, preloaded, `font-display: swap`, size-adjusted fallback; Latin + Cyrillic only | ADR-0001, `src/app/fonts.ts` |
| Shared frame | Every page renders inside `SiteHeader` / `SiteFooter`, filled through props; the header has a fixed height and stays on one line from 375 px; no link to a page that does not exist yet | ADR-0004, `src/components/` |
| Internationalisation | Frame strings live in a shared `Site` namespace in `messages/{uk,en}.json`; the site-wide 404 imports both files directly (the documented bilingual exception); no retyped copy | CLAUDE.md i18n rule, spec §6.1 |
| Brand identity data | The Instagram handle shown anywhere (header, footer, Direct handoff) comes only from the site settings through `getSiteSettings`; never hard-coded | Spec AC-07, `src/lib/content/settings.ts` |
| Accessibility | Contrast floors from spec §6 checked by a unit test over the exact pair list; touch targets ≥ 44 px; the logo link's accessible name is the brand name; focus outline uses a role token | Spec §6, design canon |
| Error handling | Missing or invalid site settings fail the build, as today; a missing font file fails the build through next/font; there is no runtime error path | architecture map §Conventions |
| Hidden products | The frame never names a product; the not-found views add nothing that hints at the hidden one (product-page AC-05 rule kept) | Spec §6.1 |
| Logging / auth / IDs / events | N/A: static styling, no runtime, no new identifiers | — |

## 9. Architecture decisions

| # | Title | Status | Section |
|---|---|---|---|
| 0001 | Self-host the brand fonts with next/font/local | Accepted | §4 |
| 0002 | Inline the wordmark as SVG markup | Accepted | §4 |
| 0003 | Separate brand palette and role tokens, and reset the default palette | Accepted | §4 |
| 0004 | Render one prop-driven site frame in both not-found views | Accepted | §4 |

ADR files live under `docs/features/visual-identity/adr/NNNN-<title>.md`.

## 10. Quality requirements

**QG-1. Brand assets stay within the page-speed budget**
- **When:** the built product page and the site-wide "page not found" view are loaded on mobile.
- **Then:** Largest Contentful Paint ≤ 2.9 s on the product page and ≤ 2.5 s on the "page not found" view (spec §6, revised 2026-12-05); first-view page weight including fonts and logo ≤ 500 KB; fonts plus the logo in the first view (product photos excluded) ≤ 150 KB.
- **How verify:** Lighthouse mobile in CI on both pages (`lighthouserc.json` gains the site-wide 404 URL; the existing `largest-contentful-paint` and `total-byte-weight` assertions). A CI check sums the font files the built product page loads plus the bytes of the inline logo SVG; there is no separate logo file (ADR-0002).

**QG-2. Stable, readable first paint on a slow connection**
- **When:** the font requests are delayed, or blocked, while a visitor opens a product page at 375 by 667 and at 1280 by 800.
- **Then:** text is readable at once in the size-matched fallback and is replaced by the brand typefaces when they arrive; the header keeps its height and stays on one line; there is no sideways scroll; CLS ≤ 0.1.
- **How verify:** Lighthouse in CI for CLS; e2e with the font requests delayed asserts the CLS budget, the header height and one line, and no sideways scroll at both sizes. The "logo request blocked" case from spec §6 becomes a build without the logo SVG, asserting the brand name as text in the same fixed logo area (ADR-0002).

**QG-3. One source of brand truth**
- **When:** any page is built, and when the tokens or a page change.
- **Then:** every colour pair in use meets ≥ 4.5:1 for text (terracotta on white and on cream, cream and white on terracotta, near-black brown on white and on cream, muted text on white and on cream) and ≥ 3:1 for button and label outlines on white and on cream; Lighthouse accessibility score ≥ 95; no colour value or typeface is written outside the shared tokens and building blocks; the Instagram profile is the single one from the site settings.
- **How verify:** a unit test over exactly this list of pairs, reading the values from `src/app/globals.css`; Lighthouse in CI; a unit test that searches `src/` for raw colour and typeface values (allow-list: `globals.css`, `fonts.ts`, and the inline logo SVG, which colours itself through `currentColor`); an e2e assertion that the header, footer and Direct handoff show the same handle as `content/site.json`.

## 11. Risks and technical debt

| Risk / debt | Severity | Mitigation | Owner |
|---|---|---|---|
| The owner's logo does not exist yet, and ADR-0002 needs it as SVG with the lettering in outlines. Her design tool may only export SVG on a paid plan (spec §8 OQ 1, blocks `sdd:implement`) | High | Ask for an outlined SVG in cream (the colour comes from `currentColor`); if only a PNG is available, trace it into vectors and let the owner confirm the result; `sdd:implement` waits for the files (spec §8 OQ 1); the brand-name text fallback covers only the AC-04 case of a missing logo, it is not a substitute for the files | developer (asks the business owner), before `sdd:implement visual-identity` |
| The fonts-plus-logo budget of 150 KB is tight for four weight and subset combinations | Medium | Write the budget check first; pick variable or static files by measured size; subset to Latin + Cyrillic only | developer |
| Cormorant Garamond's full-height figures depend on the `lnum` feature surviving in the prepared files | Medium | Keep `lnum` when subsetting; an e2e or unit check that the shipped file exposes `lnum`, plus the owner's visual review of a price | developer |
| A tall (portrait) main photo can push the name and price below the first screen at 375 by 667 (AC-02) | Medium | Cap the main photo's height on phones while showing the whole photo; the AC-02 e2e includes a portrait demo photo | developer |
| The Lighthouse SEO assertion (score = 1) would apply to the site-wide 404, which has no title or description and is a not-found page by nature | Medium | Split the assertions per URL with `assertMatrix`: SEO stays on the product page, LCP, weight and accessibility cover both pages | developer |
| The site-wide 404 assembles its strings and site settings outside next-intl | Low | Strings are imported from both message files, never retyped; e2e checks both delivery notes and the handle on `out/404.html` | developer |
| The gift certificate spells the Instagram profile without the underscore (spec §8 OQ 2) | Low | The site shows only the handle from the site settings (AC-07) | developer (tells the business owner), before the real launch (roadmap step 10) |
| Figma variables can drift from the code tokens | Low | The code is the source of truth (design canon); update the Figma variables when `globals.css` changes | developer |
| Brownfield: `docs/architecture-map.md` reflects `a531777`, and `docs/design-system.md` still calls the tokens placeholders and lists Header/Footer as missing | Low | Implement registers SiteHeader, SiteFooter and BrandLogo and the new token names in the design canon; re-run `/sdd:survey` after this feature | developer |

**Accepted debt (acceptable in v1, plan to fix later):**
- No dark theme (spec §3).
- No space is reserved in the header for the language switcher; roadmap step 5 fits it into the one frame (ADR-0004).
- The inline logo repeats a few KB in every page's HTML instead of being cached once (ADR-0002).

## 12. Glossary

| Term | Meaning |
|---|---|
| Brand palette | The brand's own colours: terracotta #8C1F02, cream #FFF4C5 and white #FFFFFF. NOT the helper shades the site derives from them (CONTEXT) |
| Helper shades | The colours the site derives from the palette: darker terracotta for hover, near-black brown for long text, muted text. Flag for `/sdd:glossary` |
| Role token | A token named after what a colour does (primary, background, highlight surface, text on primary), pointing at a palette colour. Components use only these. Flag for `/sdd:glossary` |
| Logo | The brand's wordmark «PUNDYK» with «leathercraft» beneath, as the owner designed it, shown as her exported image, here inline SVG. NOT the heading typeface (CONTEXT) |
| Site frame | The shared header and footer every page shows. Flag for `/sdd:glossary` |
| Full-height figures | Digits that all stand on the baseline at capital height (lining figures), so «1 800 грн» can't be misread |
| Size-matched fallback | The system typeface shown before the brand typefaces arrive, scaled to their metrics so nothing moves when they swap in |
| Site settings | The catalog-wide values the owner keeps apart from products, including the brand's single Instagram profile (CONTEXT) |
| Hidden product | A product withheld from the public site; its address reaches the site-wide "page not found" view (CONTEXT) |
| Social follower / Search visitor / Visitor | As in CONTEXT: a follower opens shared links, a search visitor arrives from search, a visitor is either |
| Direct handoff | The buy action on a product page that opens Instagram Direct with a ready message (CONTEXT) |
