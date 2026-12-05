---
status: Draft
owner: "developer (Architect / Tech Lead)"
reviewers: ["Tech Lead"]
updated_at: "2026-12-04"
feature_size: "M"
target_surfaces: [web-frontend]  # filled in §4 — subset of: backend-service | web-frontend | mobile-app | desktop-app | cli | worker | library-sdk. Read (never re-derived) by api/sequences/tasks/plan-tests/review → _shared/surfaces.md
---

# Software Architecture Document — product-page

> **Inputs:** [spec](./spec.md) · [ux-flows](./ux-flows.md) · [glossary](../../../CONTEXT.md) · [architecture map](../../architecture-map.md) · repo ADRs [0001](../../adr/0001-use-nextjs-static-export-with-typescript.md)–[0004](../../adr/0004-use-locale-prefixed-urls-with-next-intl.md)

## 1. Introduction and goals

**Intent.** Every catalog product gets its own prebuilt, indexable page in Ukrainian and English. The page gives a search visitor or a social follower everything they need to decide: photos, price, honest availability, details, lead time and name embossing. It ends in a Direct handoff that carries the exact item into the brand's Instagram Direct (spec §2). The business owner maintains the products, and a mistake in their content must never reach the live site silently (spec US-08).

**Top-3 quality goals (1-liners; full scenarios in §10):**

1. **Publication integrity.** A visible product that breaks a publication rule never reaches the live site. The live site stays on its last complete version, and the reason reaches the business owner in plain words.
2. **Availability freshness.** A change the owner saves is what visitors see within 10 minutes, including inside Instagram's in-app browser.
3. **Mobile page speed.** The product page's main content paints in ≤ 2.9 s on mobile (was ≤ 2.5 s; raised by visual-identity spec §6, 2026-12-05), and the first view weighs ≤ 500 KB.

**Stakeholders.**

| Role | Interest | Sign-off owner? |
|---|---|---|
| Search visitor | Decides from the page alone, finds it in search | No |
| Social follower | Opens shared links, trusts the shown availability | No |
| Visitor | Reaches Direct with the item named | No |
| Business owner | Maintains products; must learn when a product can't be published | No (consulted on §10/§11 via the developer) |
| Developer | Builds and runs the site; acts as Architect / Tech Lead | Yes |

## 2. Constraints

**Technical.**
- TypeScript (strict) on Node.js 26 LTS, npm (repo ADR-0001).
- Next.js 16 App Router with `output: 'export'` and `trailingSlash: true`. Every page is prebuilt static HTML, and there is no server runtime: no API routes, middleware, server actions or ISR (ADR-0001, architecture map §Constraints).
- next-intl 4, locales `uk` (default) and `en`, always locale-prefixed URLs (ADR-0004).
- Content is JSON files in git, validated with zod at build time. The owner edits it with Sveltia CMS at `/admin`, signing in with GitHub (ADR-0002).
- Images go through next-image-export-optimizer, which makes WebP variants at build time. Styling is Tailwind CSS 4 plus shadcn/ui.
- Hosting is Cloudflare Pages on the free plan: a rebuild on every push to the default branch, about 1–3 minutes, 500 builds per month (ADR-0003).

**Organisational.**
- One developer builds and maintains the site, with no deadline (idea brief §4). The first version runs on demo data and is shown to the business owner before any real launch.
- Running cost is $0 per month apart from the domain (architecture map guiding constraint).

**Conventions.**
- [`CLAUDE.md`](../../../CLAUDE.md) and architecture map §Conventions: only `src/lib/content/` reads `content/**`, localized fields are `{ uk, en }` with the `en → uk` fallback in one place, and the slug is the public identity and the file name.
- A schema change ships in one commit with `public/admin/config.yml` and the demo content. The schema test fails on drift.
- Every user-facing string comes from `messages/{uk,en}.json` or localized content. Every page sets `generateMetadata`.
- **Deliberate deviation:** CLAUDE.md asks every page for `alternates.languages` (incl. `x-default`) and product pages for JSON-LD `Product`. This feature sets title, description, canonical and the share preview card only; hreflang and JSON-LD belong to the SEO layer, roadmap step 6 (spec §3).

**Regulatory / external.**
- No personal data is collected on the site (spec §6.1).
- Instagram behaviour is outside our control. The Direct link is documented only for the Instagram app (§4 E, ADR-0004).
- No international shipping. English pages must not imply it (idea brief §6; the wording belongs to roadmap step 5).

## 3. Context and scope

The site is a static, prebuilt catalog. Visitors read product pages served from Cloudflare's network and leave for Instagram Direct to buy. The business owner changes products through the catalog editor, which commits to the GitHub repository. Every commit triggers a rebuild that validates the content before the new version goes live.

<!-- brownfield: skeleton only — the scaffold (commit 62a8d7e) provides the content schema, reader, demo data, CMS config and CI; no product page exists yet. -->

**External systems (in / out):**

| Actor or system | Type | Interaction |
|---|---|---|
| Search visitor | Person | Arrives from search results and reads a product page |
| Social follower | Person | Opens a shared product link from Instagram and sees its preview card |
| Business owner | Person | Edits products in the catalog editor; receives the failure email when a publication stops |
| Search engines | System (external) | Crawl product pages and show title and description in results |
| Instagram | System (external) | Where the Direct handoff lands; its in-app browser opens shared links and fetches preview cards |
| GitHub | System (external) | Holds code and content; sign-in for the catalog editor; runs the CI check and emails the person who made the change when it fails |
| Cloudflare Pages | System (external) | Builds every push and serves the static site; keeps the previous deployment live when a build fails |

**C4 Context (L1):**

```mermaid
C4Context
    title product-page — System Context

    Person(visitor, "Visitor", "Search visitor or social follower reading a product")
    Person(owner, "Business owner", "Maintains products in the catalog editor")

    System(site, "Pundyk catalog site", "Prebuilt bilingual product pages and the catalog editor")

    System_Ext(search, "Search engines", "Crawl and list product pages")
    System_Ext(instagram, "Instagram", "Direct conversations, in-app browser, link previews")
    System_Ext(github, "GitHub", "Content repository, editor sign-in, CI check and failure email")
    System_Ext(pages, "Cloudflare Pages", "Builds each push and serves the site")

    Rel(visitor, site, "Reads product pages", "HTTPS")
    Rel(visitor, instagram, "Continues in Direct with the ready message", "app link")
    Rel(search, site, "Crawls", "HTTPS")
    Rel(instagram, site, "Fetches link preview", "HTTPS")
    Rel(owner, site, "Edits products in the catalog editor", "HTTPS")
    Rel(site, github, "Commits content changes", "GitHub API")
    Rel(github, pages, "Triggers a build on push", "webhook")
    Rel(github, owner, "Emails the reason when the check fails", "email")
    Rel(pages, site, "Deploys a validated build")
```

## 4. Solution strategy

**Target surface.** `web-frontend` only. The feature is a set of public pages; it introduces no backend service, worker or app. **UI architecture:** fully prerendered static pages (SSG through static export), which applies repo ADR-0001 and is therefore not a new decision here. The one client-side island is the Direct handoff control (E). The UI builds on the scaffold's foundation: Tailwind tokens in `src/app/globals.css` and the scaffolded home page as the page precedent. `src/components/ui/` is still empty, so the shadcn/ui primitives this page needs (button, badge) are added by this feature.

**Top strategic choices:**

1. **A — Decide everything at build time.** Every product page is generated per visible product × locale, with its availability state, details, ready Direct messages for that state and metadata baked into the HTML. The browser runs no data fetching. This serves quality goal 3 (nothing to wait for after load) and follows the no-server-runtime constraint. Freshness (goal 2) then rests on publication speed and caching (§7, §8), not on runtime reads.
2. **B — Content validation is the publication gate, and its failure reaches the owner by email** ([ADR-0001](./adr/0001-gate-publication-on-content-validation-and-email-the-owner-via-the-ci-check.md)). One validation step runs in both the Cloudflare build and the GitHub CI check. It applies the publication rules from spec §5, and any violation fails the build, so Cloudflare keeps the previous deployment live. The validator writes each reason in plain Ukrainian, naming the product and the field, into the CI job summary. GitHub emails the account that made the failing change, with a link to that summary. Once roadmap step 7 gives the owner their own GitHub sign-in, that account is the business owner's; until then catalog commits, and so the email, are the developer's (§11). This resolves spec §8 Q1.
3. **C — Visibility is applied in one place, before anything is built** ([ADR-0002](./adr/0002-filter-hidden-products-in-the-content-layer-and-validate-only-visible-ones-strictly.md)). The content layer splits products into visible and hidden. Hidden products are validated only for the shape every file needs and never leave the content layer. Pages, the future listings and the future sitemap only ever receive visible products. The content layer (`src/lib/content/`) is a build-time library inside both containers in §5, not a container of its own. That makes "hidden means absent" (spec AC-05, AC-14) a property of one function, not of every page.
4. **D — The page address is the product's file name, fixed at creation and never reused** ([ADR-0003](./adr/0003-use-the-product-file-name-as-the-permanent-page-address-and-guard-reuse-in-the-publication-gate.md)). The slug the owner types when creating a product becomes its file name and its address for good. An address guard, part of the publication gate in both the Cloudflare build and CI, compares against the repository history. It stops the publication if a slug that once belonged to another product is used again, or if a published product's file is renamed. The build fetches full history first; if it can't, the gate fails closed. The spec allows correcting an address until first publication; here that is done by deleting and recreating the hidden draft (§11).
5. **E — The Direct handoff copies the ready message and opens the brand's Direct link** ([ADR-0004](./adr/0004-copy-the-ready-message-and-open-the-ig-me-direct-link-with-a-visible-fallback.md)). Instagram documents no way to pre-fill Direct text, and its Direct link works only in the Instagram app. So the page offers two visible controls side by side: a «Copy message» button that copies the ready message in one tap and keeps the visitor on the page, and a «Write in Direct» link to `ig.me/m/<handle>` that also tries to copy in the same tap. The ready message is always shown as selectable text next to the brand's profile name. On desktop, the link goes to the brand's Instagram profile instead. This resolves spec §8 Q2.

Each tactical decision in later sections should trace to one of these seeds. Tactical decisions that *contradict* a strategic choice are red flags — surface them in §11.

## 5. Building block view

The style is the repo's content-site layering: route segments → features → content layer, with direct imports only and no runtime services. This feature adds one route, creates the `catalog` feature module (empty in the scaffold), extends the content layer and adds three scripts. Everything except the Direct handoff island is a server component rendered at build time.

**Internal decomposition:**

```
src/app/[locale]/products/[slug]/page.tsx   route: generateStaticParams (visible products × locales),
                                            dynamicParams = false, generateMetadata (title, description,
                                            canonical, share preview card), notFound() for unknown slugs
src/app/[locale]/layout.tsx                 extended: commit-id meta tag (build's commit) for the freshness check
src/components/ui/                          shadcn/ui primitives added for the page (button, badge)
src/features/catalog/                       new module
├── index.ts                                public exports of the feature
├── product-page.tsx                        server component: gallery, price, availability, details,
│                                           lead time, embossing and gift-wrapping notes, category name
├── ready-message.ts                        builds the ready Direct message per availability × embossing × locale
└── components/direct-handoff.tsx           the only client island: «Copy message» button, «Write in Direct» link,
                                            visible message + profile name
src/lib/content/
├── schema.ts                               lenient base schema (every file) + strict visible-product rules
├── index.ts                                visible / hidden split; public functions return visible only
├── validate.ts                             publication rules → plain-Ukrainian reasons (product + field), incl.
│                                           slug field ≠ file name and reused/renamed address
└── site.ts                                 reads content/site.json (Instagram handle, gift-wrapping note)
content/site.json                           brand settings the owner can edit
content/products/*.json, content/categories/  demo content updated with the schema (one commit)
public/admin/config.yml                     editor collections updated with the schema (one commit)
scripts/validate-content.ts                 the publication gate: runs validate.ts and check-addresses.ts before the
                                            build (Cloudflare and CI); fails it; writes the CI job summary
scripts/check-addresses.ts                  address guard: fetches full history if shallow, fails closed without it
scripts/check-freshness.ts                  CI: polls the live page until its commit id matches, records latency
.github/workflows/ci.yml                    extended: full-history checkout, gate, Lighthouse; a separate freshness job on pushes to main
messages/{uk,en}.json                       labels, availability words, message templates
public/_headers                             cache rules (§7)
```

Page addresses follow [ADR-0005](./adr/0005-serve-product-pages-under-a-shared-products-segment-after-the-locale.md): `/<locale>/products/<address>/`.

**C4 Container (L2):**

```mermaid
C4Container
    title product-page — Containers

    Person(visitor, "Visitor")
    Person(owner, "Business owner")

    Container_Boundary(site, "Pundyk catalog site") {
        Container(web, "Product pages", "Next.js static export, React server components", "Prebuilt uk and en product pages, share preview card, one client island for the Direct handoff")
        Container(validator, "Publication gate", "Node scripts, build time and CI", "Publication rules and address guard, plain-Ukrainian reasons; reads content through the content layer")
        Container(editor, "Catalog editor", "Sveltia CMS static app", "Owner edits products, commits to GitHub")
    }

    ContainerDb(files, "Content files", "JSON + images in git", "Products, categories, site settings, photos")
    System_Ext(github, "GitHub", "Repository, CI check, failure email")
    System_Ext(pages, "Cloudflare Pages", "Build and static hosting")
    System_Ext(instagram, "Instagram", "Direct conversation, link previews")
    System_Ext(search, "Search engines", "Crawl product pages")

    Rel(visitor, web, "Reads a product page", "HTTPS")
    Rel(web, instagram, "Direct link from the handoff island", "app link")
    Rel(search, web, "Crawls", "HTTPS")
    Rel(instagram, web, "Fetches link preview", "HTTPS")
    Rel(owner, editor, "Edits products", "HTTPS")
    Rel(editor, github, "Commits changes", "GitHub API")
    Rel(github, pages, "Triggers build", "webhook")
    Rel(pages, validator, "Runs before rendering")
    Rel(validator, files, "Validates", "content layer")
    Rel(web, files, "Rendered from visible products", "content layer, build time")
    Rel(github, owner, "Emails failed check", "email")
```

## 6. Runtime view

**Critical flow 1: visitor reaches Direct with the item named**

```mermaid
sequenceDiagram
    actor Visitor
    participant Web as Product pages (handoff island)
    participant IG as Instagram
    Visitor->>Web: opens the product page
    Web-->>Visitor: prebuilt page with state, details, the ready message and the profile name
    alt phone with the Instagram app
        Visitor->>Web: taps «Write in Direct»
        Web->>Web: tries to copy the ready message in the same tap
        Web->>IG: opens the brand's Direct link
        IG-->>Visitor: Direct thread with the brand
        Visitor->>IG: pastes and sends the message
    else no app, not signed in, or desktop
        Visitor->>Web: taps «Copy message»
        alt clipboard allowed
            Web-->>Visitor: message copied, visitor stays on the page
        else clipboard refused
            Visitor->>Web: selects the visible message by hand
        end
        Visitor->>IG: writes to the profile name later, from any device
    end
```

A phone visitor without the app who taps «Write in Direct» anyway lands on Instagram's web page, where Direct doesn't open (ADR-0004). The «Copy message» button beside the link is their path, which is why both controls are always shown.

**Critical flow 2: owner change → publication or stop**

```mermaid
sequenceDiagram
    actor Owner as Business owner
    participant Editor as Catalog editor
    participant GH as GitHub
    participant CF as Cloudflare Pages
    participant Gate as Publication gate
    Owner->>Editor: saves a product
    Editor->>GH: commits the change as the owner
    par build on Cloudflare
        GH->>CF: push triggers a build
        CF->>Gate: validate content and run the address guard
        alt all visible products pass
            Gate-->>CF: ok
            CF-->>CF: render and deploy the new version
        else a visible product breaks a rule
            Gate-->>CF: fail with reasons
            CF-->>CF: keep the previous deployment live
        end
    and check on GitHub
        GH->>Gate: CI runs validation and the address guard
        alt failure
            Gate-->>GH: reasons in plain Ukrainian in the job summary
            GH-->>Owner: failed check email with a link to the reasons
        end
    end
```

### Flow 3: build renders pages from visible products only

Build time, synchronous. Covers US-01, US-02, US-05, US-06, US-07 (AC-01, AC-05, AC-06, AC-07, AC-11, AC-13, AC-14). Nothing here runs in the visitor's browser: every state-dependent choice is baked into the HTML (§4 A).

```mermaid
sequenceDiagram
    autonumber
    participant C as #lt;client#gt; build run
    participant S as #lt;service#gt; content layer
    participant D as #lt;data-store#gt; content files
    participant O as #lt;data-store#gt; published site

    Note over C,S: Precondition: the publication gate has passed (flow 5)
    C->>S: ask for visible products and site settings
    S->>D: read products, categories and site settings
    D-->>S: all product files
    S->>S: split products into visible and hidden
    S-->>C: visible products only, resolved per locale
    Note over C,S: hidden products never leave the content layer (AC-05, AC-14)
    loop each visible product and each locale
        alt in stock
            C->>C: show price and gift-wrapping note, compose a buy request message
        else made to order
            C->>C: show price, gift-wrapping note and «ready in about N days», compose an order request message
        else sold out
            C->>C: leave out price, lead time, embossing and gift-wrapping notes, compose a similar-item question
        end
        opt name embossing offered and not sold out
            C->>C: add the embossing note and invite initials in the message
        end
        C->>C: leave out empty materials, dimensions and colours (AC-13)
        C->>C: show the Ukrainian text where an English field is empty
        C->>C: set title and description naming product and brand, canonical at the permanent address, share card from the main photo
    end
    C->>O: write the prebuilt pages and the not-found page
    Note over C,O: persists one prebuilt page per visible product and locale, keyed by locale and address
    Note over C,O: Postcondition: every visible product has a uk and an en page, a hidden or unknown address has none
```

### Flow 4: a visitor or a crawler opens a product address

Runtime, synchronous, UI-driven. Covers US-01, US-03, US-04, US-05, US-06, US-07 (AC-01, AC-05, AC-06, AC-07, AC-11, AC-13). Follows ux-flows SCR-05 or SCR-03, then SCR-01, or SCR-02 for a missing page.

```mermaid
sequenceDiagram
    autonumber
    actor U as #lt;user#gt; visitor or crawler
    participant UI as #lt;ui#gt; product page
    participant S as #lt;service#gt; static hosting
    participant O as #lt;data-store#gt; published site
    participant X as #lt;external-system#gt; Instagram

    Note over U,S: Precondition: the last complete publication is live (flow 3)
    opt a follower meets a shared link in Instagram (SCR-05)
        X->>S: fetch the page for the link preview
        S->>O: look up the page by locale and address
        O-->>S: prebuilt page
        S-->>X: share card with main photo, name and price (no price when sold out)
    end
    U->>S: open the product address under its locale
    S->>O: look up the page by locale and address
    alt a page exists (visible product, SCR-01)
        O-->>S: prebuilt page
        S-->>UI: page with title, description and canonical naming product and brand
        alt in stock
            UI-->>U: name, photos, price, «in stock», details, gift-wrapping note, Direct handoff (AC-01)
        else made to order
            UI-->>U: «made to order», «ready in about N days», embossing note if offered, order handoff (AC-07)
        else sold out
            UI-->>U: «sold out», photos and details without price, «ask about a similar item» (AC-06)
        end
        Note over U,UI: empty optional details are simply absent (AC-13)
        U->>UI: chooses the Direct handoff (flow 1)
    else no page (hidden, never published or mistyped, SCR-02)
        O-->>S: nothing at that address
        S-->>UI: the site's not-found page
        UI-->>U: page not found, no trace of the product, a way on to the home page (AC-05)
    end
    Note over U,S: Postcondition: nothing is computed at request time, a crawler reads the same title and description at the same address (AC-11)
```

### Flow 5: the publication gate decides pass or stop

Build time and CI, asynchronous (started by a push). Covers US-05, US-07, US-08 (AC-03, AC-04, AC-08, AC-09, AC-11, AC-14). This is the inside of the "Publication gate" participant in flow 2. ADR-0001, ADR-0002, ADR-0003.

```mermaid
sequenceDiagram
    autonumber
    participant C as #lt;client#gt; build or CI run
    participant G as #lt;service#gt; publication gate
    participant S as #lt;service#gt; content layer
    participant D as #lt;data-store#gt; content files and history
    participant X as #lt;external-system#gt; CI job summary

    Note over C,G: Trigger: a pushed commit starts the hosting build and the CI check (flow 2)
    C->>G: run the gate for the pushed commit
    G->>G: key the run by commit id, a re-run of the same commit gives the same verdict
    G->>S: load every product file
    S->>D: read products, categories and site settings
    D-->>S: all files
    S->>S: check the base shape of every file, hidden ones included
    S->>S: apply the strict publication rules to visible products only
    Note over S: a hidden incomplete product is exempt, one made visible while incomplete is checked like any other (AC-14)
    S-->>G: rule violations per visible product and field
    G->>D: read every address ever published from the history
    opt the clone is shallow
        G->>D: fetch the full history
    end
    G->>G: compare current file names with past addresses and their products
    alt every visible product passes and no address conflict
        G-->>C: pass, rendering continues (flow 3)
    else a publication rule is broken (AC-03, AC-04, AC-08, AC-09)
        G-->>C: fail, one plain-Ukrainian reason per product and field
    else an address is reused or a published file is renamed (AC-11)
        G-->>C: fail, naming the product and the address it conflicts with
    else the full history cannot be read
        G-->>C: fail closed, the address check could not run
    end
    Note over C,G: retry: none automatic, the next save starts a fresh run for its own commit
    alt the run failed
        C->>C: keep the previous deployment live
        C->>X: write the reasons to the job summary
        Note over C,X: persists the failure reasons per commit in the job summary, linked from the failure email (flow 2)
        Note over C,G: dead-letter: the failed commit is never published, it waits until a later commit fixes it
    end
    Note over C,G: Postcondition: either every visible product passes and the new version renders, or the live site stays on its last complete version
```

### Flow 6: a saved change reaches an already shared link

Runtime plus a CI check, asynchronous (starts after a deploy). Covers US-03 (AC-10) and quality goal 2. Caching rules are in §7.

```mermaid
sequenceDiagram
    autonumber
    actor U as #lt;user#gt; social follower
    participant UI as #lt;ui#gt; in-app browser page
    participant S as #lt;service#gt; static hosting
    participant O as #lt;data-store#gt; published site
    participant K as #lt;client#gt; CI freshness check

    Note over U,S: Precondition: the owner changed a product from in stock to sold out and the gate passed (flows 2, 5)
    S->>O: deploy the new version with its commit id
    Note over S,O: persists the new deployment, HTML revalidates on every request, hashed assets stay immutable, product photos are cached for 10 minutes
    par freshness check in CI
        K->>K: key the check by the pushed commit id
        loop until the commit id matches or 15 min pass
            K->>S: request the product page with caching bypassed
            S->>O: read the current page
            O-->>S: page with its commit id
            S-->>K: page
        end
        Note over K,S: retry: repeated polling is the retry, bounded at 15 min
        alt the commit id matches
            K->>K: record the commit-to-live latency
        else 15 min pass without a match
            K->>K: fail the CI check with the measured delay (dead-letter)
        end
    and the follower opens the shared link
        U->>UI: opens the link inside Instagram
        alt the in-app browser holds an older copy
            UI->>S: ask whether the copy is still current
            S->>O: read the current page
            O-->>S: new page
            S-->>UI: newer page replaces the old copy
        else no copy held
            UI->>S: request the page
            S->>O: read the current page
            O-->>S: page
            S-->>UI: current page
        end
        UI-->>U: product shown as sold out (AC-10)
    end
    Note over U,UI: if the in-app browser ignores revalidation, a version query on shared links is the fallback (§11)
    Note over U,S: Postcondition: 10 minutes after the save, any fresh or revalidated open shows the new state
```

**Coverage.**

| Spec item | Shown by |
|---|---|
| US-01 | Flows 3, 4 |
| US-02 | Flow 1, flow 3 (message per state) |
| US-03 | Flow 4 (share card), flow 6 |
| US-04 | Flow 4 «sold out» branch, flow 1 |
| US-05 | Flow 3 (visible / hidden split), flow 4 «no page» branch, flow 5 (hidden exempt) |
| US-06 | Flow 3 «made to order» branch and embossing option, flow 4 |
| US-07 | Flow 3 (title, description, canonical), flow 4 postcondition, flow 5 (address guard) |
| US-08 | Flow 2 (email), flow 5 (reasons) |
| AC-01 | Flow 3 «in stock», flow 4 «in stock» |
| AC-02 | Flow 1 «phone with the Instagram app» |
| AC-03 | Flow 5 «a publication rule is broken», flow 2 failure branch |
| AC-04 | Flow 5 «a publication rule is broken» |
| AC-05 | Flow 3 (hidden never leaves the content layer), flow 4 «no page» |
| AC-06 | Flow 3 «sold out», flow 4 «sold out», flow 1 |
| AC-07 | Flow 3 «made to order» and embossing option, flow 4 «made to order» |
| AC-08 | Flow 5 «a publication rule is broken» |
| AC-09 | Flow 5 «a publication rule is broken» |
| AC-10 | Flow 6 |
| AC-11 | Flow 3 (canonical at the permanent address), flow 4 postcondition, flow 5 «address reused or renamed» |
| AC-12 | Flow 1 «no app, not signed in, or desktop» with the clipboard branches |
| AC-13 | Flow 3 (empty details left out), flow 4 note |
| AC-14 | Flow 3 (hidden split), flow 5 (hidden exempt, checked once made visible) |

No acceptance criterion is non-runtime: every one is shown by a flow or a branch.

**Notes for later stages (flagged, not decided here).**
- Flows 1 and 2 were drawn by `design` with concrete participants (Instagram, GitHub, Cloudflare Pages) and without `###` headings. They are kept unchanged. Flows 3–6 use the generic vocabulary. Aligning the two styles is a manual edit if wanted.
- Participants that §5 shows only as external systems: «static hosting» (Cloudflare Pages in the C4 view), «in-app browser page» (Instagram's in-app browser) and «CI job summary» (GitHub). No new container is implied.
- Persist steps for `data-model`: there is no database. What gets written is files and records: one prebuilt page per visible product and locale, keyed by locale and address (flow 3). The failure reasons per commit go to the job summary (flow 5), and each deployment carries its commit id (flow 6). The address guard looks up past addresses in the repository history (flow 5). The content schema itself changes (§5 `schema.ts`, `content/site.json`), and that is the `data-model` input.
- The publication gate has no automatic retry because its verdict is deterministic per commit. A failed history fetch therefore stops publication until the next save or a manual re-run (flow 5, ADR-0003 fail-closed). Worth a line in `tasks` if a fetch retry is wanted.
- The CI freshness check gives up at 15 minutes (§7). That is above the 10-minute target in AC-10, so a 10–15-minute delay is recorded but does not fail CI (flow 6).

## 7. Deployment view

Cloudflare Pages builds every push to the default branch and serves `out/` from its edge network. There are no replicas or servers to operate. GitHub Actions runs the CI check (lint, typecheck, tests, publication gate with the address guard, build, e2e, Lighthouse, freshness) on the same push, with a full-history checkout. The Cloudflare build runs the same gate and fetches full history itself if its clone is shallow. A failed Cloudflare build leaves the previous deployment live, which is the publication gate's fallback (ADR-0001).

**Caching (freshness, quality goal 2):** `public/_headers` sets HTML pages to revalidate on every request (`Cache-Control: public, max-age=0, must-revalidate`). Hashed build assets (`/_next/static/*`) get a one-year immutable lifetime. Product photos and their optimized variants (`/images/products/*`) keep stable names, so a replaced photo must not stay cached for a year: they get `public, max-age=600, stale-while-revalidate=86400`, which keeps a changed photo within the 10-minute target (review F7). Every page carries the build's commit id in a meta tag (set in `src/app/[locale]/layout.tsx`), so a check can confirm the live version.

**Monitoring:**
- Build status: the Cloudflare Pages deployment list. CI result and job summary on GitHub (the owner gets the failure email).
- Lighthouse in CI on one built product page: LCP, transfer size, accessibility and SEO scores against spec §6.
- A free external uptime monitor polls one product page (availability ≥ 99.9% monthly).
- Freshness: a separate CI job (`freshness`, `scripts/check-freshness.ts`) starts on every push to the default branch, in parallel with the main job, once `FRESHNESS_CHECK` is switched on. It polls the live product page with caching bypassed until it serves the pushed commit id or a newer commit that contains it (a later save deployed first), up to 15 minutes, and records the time from the commit to the match (publication latency) (reviews F5, F6).

**Scaling thresholds:**
- Cloudflare free plan: 500 builds per month, about 16 owner saves per day. A batch of edits is still one build per save. Above about 12 saves on most days, revisit (batch saves, or debounce publication).
- Images in git: revisit (e.g. external object storage) once `public/images/` passes about 1 GB (architecture map).
- Build time grows with products × locales × image variants. Above 10 minutes, the 10-minute worst case in spec §6 is at risk, so cache optimized images between builds.

## 8. Crosscutting concepts

| Concept | Convention | Where defined |
|---|---|---|
| Content access | Only `src/lib/content/` reads `content/**`. Public functions return visible products only | architecture map §Conventions; ADR-0002 |
| Validation / errors | Errors happen at build time only. Publication rules produce reasons in plain Ukrainian naming the product and field; any reason fails the build | ADR-0001; spec §5 Product rules |
| ID / address | Address = product file name, latin kebab-case, fixed at creation (a deliberate deviation from CONTEXT.md «frozen at its first publication», §11), never reused; path `/<locale>/products/<address>/` | ADR-0003, ADR-0005 |
| Internationalisation | Labels and message templates in `messages/{uk,en}.json`; localized content fields `{ uk, en }`; an empty English field shows the Ukrainian text | repo ADR-0004; CLAUDE.md |
| SEO metadata | Every product page sets title, description, canonical and a share preview card (main photo, name, price). hreflang alternates and JSON-LD `Product` come in roadmap step 6 (deviation, §2) | architecture map §Conventions SEO; spec §3 |
| Accessibility | Every photo has alt text in the page's language; an empty photo description falls back to the product name | spec §5 Product rules, §6 |
| Output encoding | Everything the owner types (names, descriptions, alt texts) is rendered as text by React; no raw HTML insertion anywhere in the page | spec §6.1 abuse cases |
| Client code | Server components by default. The Direct handoff is the only client island in this feature | architecture map §Frontend |
| Caching | HTML revalidates on every request; hashed assets immutable; product photos cached for 10 minutes | §7 |
| Authentication | N/A in this feature. The editor's GitHub sign-in is roadmap step 7 | repo ADR-0002 |
| Logging / tracing | N/A: no runtime server. Build and CI logs are the record | — |
| Events | N/A | — |

## 9. Architecture decisions

| # | Title | Status | Section |
|---|---|---|---|
| 0001 | Gate publication on content validation and email the owner via the CI check | Accepted | §4 |
| 0002 | Filter hidden products in the content layer and validate only visible ones strictly | Accepted | §4 |
| 0003 | Use the product file name as the permanent page address and guard reuse in the publication gate | Accepted | §4 |
| 0004 | Copy the ready message and open the ig.me Direct link with a visible fallback | Accepted | §4 |
| 0005 | Serve product pages under a shared `products` segment after the locale | Accepted | §5 |

ADR files live under `docs/features/product-page/adr/NNNN-<title>.md`. Repo-wide decisions this feature builds on live in [`docs/adr/`](../../adr/).

## 10. Quality requirements

**QG-1. Publication integrity**
- **When:** the catalog contains a visible product without a Ukrainian name or description, without an availability, with a price that is not a positive whole number of hryvnias, with no photos, made to order without a lead time, pointing to a category that no longer exists, with a slug field that differs from its file name, or reusing an address that once belonged to another product, and a publication runs.
- **Then:** "the publication is stopped, the live site stays on the previous complete version", and the reason names the product and the field in plain Ukrainian and reaches the account that made the change by the failed-check email: the business owner's once roadmap step 7 ships, the developer's until then (spec AC-03, AC-04, AC-08, AC-09; ADR-0001, ADR-0003). A hidden incomplete product never stops a publication (AC-14).
- **How verify:** unit tests over fixtures for each rule, plus a test that hidden products are exempt. A CI test runs the gate on a broken fixture set and asserts a non-zero exit and the expected reasons in the summary. A test on a scratch git repo asserts the address guard fails on a reused and on a renamed address, and fails closed without history. A manual onboarding check after step 7 confirms the owner receives the email.

**QG-2. Availability freshness**
- **When:** the business owner changes a product from in stock to sold out and saves.
- **Then:** "≤ 5 min median, ≤ 10 min worst, including copies kept by browsers and Instagram's in-app browser" until a visitor opening the page sees the new state (spec §6, AC-10).
- **How verify:** the post-deploy CI step records the time from commit to the live page serving the new commit id. A test asserts the HTML cache headers. A one-off manual check opens a changed page inside Instagram's in-app browser.

**QG-3. Mobile page speed**
- **When:** a visitor opens a product page on a phone.
- **Then:** Largest Contentful Paint "≤ 2.9 s" on mobile (was 2.5 s; visual-identity spec §6, 2026-12-05), first-view page weight "≤ 500 KB", Lighthouse accessibility "≥ 95" and SEO "= 100" (spec §6).
- **How verify:** Lighthouse mobile run in CI on a built product page with three photos, failing the check below any threshold. Real-user field data once indexed.

**QG-4. Accessible photos**
- **When:** a product page is built in either language.
- **Then:** "every photo has alt text in the page's language" (spec §6).
- **How verify:** a content-schema test plus an e2e check that every gallery image on the uk and en pages has non-empty alt text, falling back to the product name.

**QG-5. Site availability**
- **When:** visitors open product pages over a month.
- **Then:** site availability "≥ 99.9% monthly" (spec §6).
- **How verify:** the external uptime monitor on one product page (§7), reviewed monthly.

## 11. Risks and technical debt

| Risk / debt | Severity | Mitigation | Owner |
|---|---|---|---|
| The Direct link's real behaviour (no app installed, Instagram's in-app browser, clipboard there, a non-business account) is undocumented or unverified | High | Test on iPhone and Android, with and without the app and inside Instagram's in-app browser, before the owner demo. Where the clipboard is refused, AC-12's «one action» degrades to selecting the visible message by hand; the device test decides whether that needs more work (ADR-0004) | developer |
| The failure email reaches the owner only after roadmap step 7 gives them their own GitHub sign-in; until then it goes to the developer | Medium | The developer relays failures until step 7 ships; QG-1's owner-email check runs after step 7 (ADR-0001) | developer |
| Cloudflare's build may clone without full history, so the address guard can't read it | Medium | The guard fetches full history itself and fails closed; check it on the first real deploy (roadmap step 8) (ADR-0003) | developer |
| GitHub's failure email is generic English, and the owner's notification settings may suppress it | Medium | Check the owner's notification settings at onboarding. The email links to the plain-Ukrainian job summary. A status inside the editor stays an option (ADR-0001) | developer |
| One invalid visible product holds back every other change, including an urgent "sold out" | Medium | The editor's step-7 checks stop most errors before saving. The reason reaches the owner by email | developer |
| Instagram's in-app browser may keep its own copy longer than the cache headers ask | Medium | Measure it in the device test. If it is stale beyond 10 minutes, add a version query to shared links | developer |
| Cloudflare free-plan limit of 500 builds per month | Low | Watch the build count monthly. Thresholds are in §7 | developer |
| Spec §8 questions left open for later steps: English fallback acceptability (step 5), keeping the demo preview out of search (step 8), owner confirmation of assortment, lead time and embossing, and whether embossing is paid (before real launch) | Medium | Tracked in spec §8 with owner and due. None blocks this design | developer |

**Accepted debt (acceptable in v1, plan to fix later):**
- Correcting a draft's address before first publication means deleting and recreating the hidden draft. The editor can't rename it (ADR-0003). This deliberately deviates from spec §5 and the CONTEXT.md «Page address» definition, which freeze the address at first publication; CONTEXT.md keeps the spec's wording until the glossary is revisited. — owner: developer
- Publication-failure feedback to the owner is an email plus a linked summary, not a status inside the editor (ADR-0001). — owner: developer

## 12. Glossary

Domain terms are canonical in [`CONTEXT.md`](../../../CONTEXT.md) (availability, business owner, Direct handoff, hidden product, lead time, name embossing, page address, publication, …). One deliberate deviation: this design fixes the page address at creation, not at first publication (§11, ADR-0003). Technical terms used in this document:

| Term | Meaning |
|---|---|
| Publication gate | The validation step that runs before rendering in the Cloudflare build and in CI. Any broken publication rule stops the publication |
| Visible / hidden split | The content-layer step that returns only visible products to every public function and validates hidden ones leniently |
| Address guard | The part of the publication gate (Cloudflare build and CI) that stops a publication when a published product's file is renamed or a once-used address is reused |
| Job summary | The page of a GitHub CI run where the gate writes its reasons in plain Ukrainian. The failure email links to it |
| Direct handoff island | The only client-side component of the page: the «Copy message» button and the «Write in Direct» link |
| Share preview card | The image, title and description shown when a product link is shared in Instagram |
