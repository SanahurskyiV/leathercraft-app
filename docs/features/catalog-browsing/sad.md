---
status: Draft
owner: "developer (Architect / Tech Lead)"
reviewers: ["Tech Lead"]
updated_at: "2026-12-05"
feature_size: "M"
target_surfaces: [web-frontend]  # filled in §4 — subset of: backend-service | web-frontend | mobile-app | desktop-app | cli | worker | library-sdk. Read (never re-derived) by api/sequences/tasks/plan-tests/review → _shared/surfaces.md
---

# Software Architecture Document — catalog-browsing

> **Inputs:** [spec](./spec.md) · [ux-flows](./ux-flows.md) · [glossary](../../../CONTEXT.md) · [architecture map](../../architecture-map.md) · repo ADRs [0001](../../adr/0001-use-nextjs-static-export-with-typescript.md)–[0004](../../adr/0004-use-locale-prefixed-urls-with-next-intl.md) · precedent: [product-page SAD](../product-page/sad.md)

## 1. Introduction and goals

**Intent.** The site gets three kinds of listing built from one product card: the home page (a short introduction to the workshop, a tile for every category with a visible product, a selection of up to eight available products and a link to the whole catalog), the catalog page (every visible product on one page) and one page per category. Every listing puts what can be bought or ordered first, newest date added first, and sold-out items after them. The catalog and every category have a permanent address and their own share preview, so the business owner can put the catalog link in the Instagram bio and send category links in Direct, and a social follower reaches any visible product from the bio in two taps. A search visitor who lands on the home page learns what the workshop makes and how buying works, and every listing is an indexable entry point to the products (spec §2).

**Top-3 quality goals (1-liners; full scenarios in §10):**

1. **Visibility integrity.** A hidden product, and a category with no visible product, leave no trace on the public site: no card, tile, navigation entry, share-preview photo, published photo file or count (spec AC-09, §6.1).
2. **Link permanence.** Once the catalog or a category address is published it keeps working. A change that would break or reassign a published category address stops the publication instead of reaching visitors (spec AC-10, AC-11).
3. **Mobile speed at catalog scale.** The home, catalog and category pages paint their main content in ≤ 2.9 s on mobile with a first view of ≤ 500 KB, and keep both at 200 visible products on the catalog page (spec §6).

Secondary goals, also expanded in §10: stable listing order across publications and languages, publication latency equal to the product page's, and accessibility / on-page search scores on every listing.

**Stakeholders.**

| Role | Interest | Sign-off owner? |
|---|---|---|
| Social follower | Opens the catalog link from the bio and category links from Direct; sees a meaningful share preview | No |
| Search visitor | Lands on the home page or a listing from search and understands the brand | No |
| Visitor | Browses any listing and reaches a product page | No |
| Business owner | Keeps listings current with no extra step; relies on shared category links staying valid; prepares hidden products and categories | No (consulted on §10/§11 via the developer) |
| Developer | Builds and runs the site; acts as Architect / Tech Lead | Yes |

## 2. Constraints

**Technical.**
- TypeScript (strict) on Node.js 26 LTS, npm (repo ADR-0001).
- Next.js 16 App Router with `output: 'export'` and `trailingSlash: true`. Every page is prebuilt static HTML and there is no server runtime: no API routes, middleware, server actions or ISR (repo ADR-0001).
- next-intl 4, locales `uk` (default) and `en`, always locale-prefixed URLs (repo ADR-0004).
- Content is JSON files in git (`content/products/`, `content/categories/`, `content/site.json`), validated with zod at build time and edited by the owner in Sveltia CMS at `/admin` (repo ADR-0002).
- Images go through next-image-export-optimizer (WebP variants at build time). Styling is Tailwind CSS 4 plus shadcn/ui primitives in `src/components/ui/`, with brand tokens from visual-identity in `src/app/globals.css`.
- Hosting is Cloudflare Pages on the free plan: a rebuild on every push to the default branch, 500 builds per month (repo ADR-0003).
- Already built by product-page and visual-identity, and extended here rather than replaced: the publication gate (`scripts/validate-content.ts` over `src/lib/content/validate.ts`), the product address guard (`scripts/check-addresses.ts`, git-history based, fails closed), the hidden-photo pruning step (`scripts/prune-images.ts`), the visible/hidden split in `src/lib/content/index.ts`, the share-preview builder pattern in `src/features/seo/`, cache rules in `public/_headers`, and the Lighthouse budgets in `lighthouserc.json` (today: the product page and the site-wide 404 only).

**Organisational.**
- One developer builds and maintains the site, with no deadline (idea brief §4). This step runs on demo data and is shown to the business owner before the real launch (roadmap step 10).
- Running cost is $0 per month apart from the domain (architecture map guiding constraint).

**Conventions.**
- [`CLAUDE.md`](../../../CLAUDE.md) and architecture map §Conventions: only `src/lib/content/` reads `content/**`; localized fields are `{ uk, en }` with the `en → uk` fallback only in `resolveLocalized`; the slug is the public identity and the file name; imports go routes → features → `lib/content`.
- A content-schema change ships in one commit with `public/admin/config.yml` and the demo content; `src/lib/content/schema.test.ts` fails on drift.
- Every user-facing string comes from `messages/{uk,en}.json` or localized content fields. Links use `Link` from `@/i18n/navigation`.
- **Deliberate deviation:** CLAUDE.md asks every page for `alternates.languages` (incl. `x-default`). The catalog and category pages set title, description, canonical and the share preview only; language alternates, structured data and the sitemap for listings belong to the SEO layer, roadmap step 6 (spec §3), as on the product page. The home page keeps the language alternates it already has, so nothing regresses.

**Regulatory / external.**
- No personal data is collected or shown on listings (spec §6.1).
- Instagram and messengers fetch and keep their own copies of link previews; the site cannot recall them (spec §6.1, accepted residual risk).
- No international shipping; English pages must not imply it (idea brief §6).

## 3. Context and scope

The site is a static, prebuilt catalog served from Cloudflare's network. This step adds the pages that list products: the home page, the catalog page and the category pages. Visitors arrive from the brand's Instagram bio, a link shared in Direct or a messenger, or a search result, and leave through a product card to the product page and from there to Instagram Direct. The business owner changes products and categories in the catalog editor; every saved change triggers a rebuild that validates the content before the new version goes live.

<!-- brownfield: scaffold + product-page + visual-identity shipped (HEAD 5af167f). Content layer with the visible/hidden split, publication gate, product address guard, photo pruning, product page and site frame exist; there is no listing page, no category page and no category field beyond slug/title/description/order. architecture-map.md is stale (reflects a531777). -->

**External systems (in / out):**

| Actor or system | Type | Interaction |
|---|---|---|
| Social follower | Person | Opens the catalog link from the bio or a category link from Direct and browses the listings |
| Search visitor | Person | Lands on the home page or a listing from search results |
| Business owner | Person | Edits products (incl. date added) and categories (incl. address, order, photo) in the catalog editor; puts the catalog link in the bio; receives the failure email when a publication stops |
| Instagram | System (external) | Holds the bio and Direct links to listings; its in-app browser opens them; fetches and keeps link previews; destination of the Direct handoff |
| Search engines | System (external) | Crawl listings and follow their links to every visible product |
| GitHub | System (external) | Holds code and content with its full history (the address guards read it); catalog editor sign-in; runs the CI check and emails the reason when it fails |
| Cloudflare Pages | System (external) | Builds every push and serves the static site; keeps the previous deployment live when a build fails |

**External: no new systems.** This step adds no third-party service; every interaction above already exists for the product page.

**C4 Context (L1):**

```mermaid
C4Context
    title catalog-browsing — System Context

    Person(follower, "Social follower", "Opens the catalog and category links from the bio and Direct")
    Person(searcher, "Search visitor", "Lands on a listing from search results")
    Person(owner, "Business owner", "Maintains products and categories in the catalog editor")

    System(site, "Pundyk catalog site", "Prebuilt bilingual home, catalog, category and product pages, plus the catalog editor")

    System_Ext(instagram, "Instagram", "Bio and Direct links, in-app browser, link previews, Direct handoff")
    System_Ext(search, "Search engines", "Crawl listings and product pages")
    System_Ext(github, "GitHub", "Content repository and history, editor sign-in, CI check and failure email")
    System_Ext(pages, "Cloudflare Pages", "Builds each push and serves the site")

    Rel(follower, instagram, "Taps the bio or a shared listing link", "app")
    Rel(instagram, site, "Opens listings, fetches share previews", "HTTPS")
    Rel(follower, site, "Browses listings and product pages", "HTTPS")
    Rel(searcher, site, "Opens a listing from a result", "HTTPS")
    Rel(search, site, "Crawls listings and follows card links", "HTTPS")
    Rel(owner, site, "Edits products and categories in the catalog editor", "HTTPS")
    Rel(site, github, "Commits content changes", "GitHub API")
    Rel(github, pages, "Triggers a build on push", "webhook")
    Rel(github, owner, "Emails the reason when the check fails", "email")
    Rel(pages, site, "Deploys a validated build")
```

## 4. Solution strategy

**Target surface.** `web-frontend` only. The feature is a set of public pages (ux-flows SCR-01–SCR-03, plus a link added to SCR-04); it introduces no backend service, worker or app. **UI architecture:** fully prerendered static pages (SSG through static export), which applies repo ADR-0001 and is therefore not a new decision here. Listings need no client-side island: the category row and tiles are plain links, and there is no filter, sorting or paging state. The pages compose the existing foundation: brand tokens from visual-identity in `src/app/globals.css`, the shadcn/ui primitives in `src/components/ui/` (Badge for availability, Button), the site header and footer, and the product page as the closest precedent.

**Top strategic choices:**

1. **A — Listings and the published-category set are derived once, in the content layer** ([ADR-0001](./adr/0001-derive-listings-and-published-categories-in-the-content-layer.md)). Pure functions in `src/lib/content/` give the listing order (available before sold out, newest date added first, undated last, ties by address), the categories that hold a visible product, each listing, the home selection and the category photo fallback. The published-category rule and the listing order are pure functions over arrays of categories and products; they never read files themselves. Pages, `generateStaticParams` and the photo pruning pass them the content on disk; the address guard passes them the files of each commit it walks, so "published" in the history means exactly what it means for the pages. This serves quality goal 1 (a category with no visible product disappears everywhere at once) and the order-stability goal (one pure function, one test).
2. **B — The catalog and categories live under one `catalog` segment** ([ADR-0002](./adr/0002-serve-the-catalog-and-categories-under-a-catalog-segment.md)). `/<locale>/catalog/` lists everything, `/<locale>/catalog/<category>/` lists one category, product pages stay at `/<locale>/products/<address>/`. Owner-chosen category addresses get their own namespace, so no later site route can collide with a frozen one (quality goal 2). An unpublished category's address is simply not generated, so the host serves the page-not-found view (AC-09).
3. **C — A category's address is its file name, frozen at first publication by the git address guard** ([ADR-0003](./adr/0003-use-the-category-file-name-as-the-frozen-address-and-extend-the-git-address-guard.md)). `scripts/check-addresses.ts` extends from products to categories: a category counts as published at the first commit whose whole catalog passes the gate while a visible product points to it. After that, renaming its file or giving its address to another category that holds a visible product stops the publication with a plain-Ukrainian reason (AC-10); before that the owner may correct it. Renaming the category's name never touches the address (AC-11). This is quality goal 2's enforcement point.
4. **D — The date added is a plain calendar day on the product, checked in the publication gate** (inline; borderline for an ADR, kept inline at the walk). Products gain an optional `dateAdded` field in `YYYY-MM-DD` form, with no time or time zone. The catalog editor's date widget defaults it to today; the owner may change it. `src/lib/content/validate.ts` adds one publication rule: a visible product whose date is later than today's calendar day in `Europe/Kyiv`, computed when the gate runs, stops the publication with a reason naming the product (AC-06). A hidden product's date is not checked. The date only feeds `orderListing` (strategy A) and is never rendered (AC-05).
5. **E — Category photos have their own folder and are pruned with the categories** ([ADR-0004](./adr/0004-store-category-photos-in-their-own-folder-and-prune-unpublished-ones-after-the-build.md)). An optional category `image` lives in `public/images/categories/`, its own media folder in the editor. After the build, `scripts/prune-images.ts` also deletes every category photo (original and variants) not used by a published category, so an empty category's photo is never published (AC-09). The fixed brand photo for the catalog and home previews is a developer asset in `public/images/brand/`; which photo it is stays open (spec §8).

Each tactical decision in later sections should trace to one of these seeds. Tactical decisions that *contradict* a strategic choice are red flags — surface them in §11.

## 5. Building block view

The style is the repo's content-site layering: route segments → features → content layer, direct imports only, no runtime services. This feature adds two routes and rewrites the home page, extends the existing `catalog` feature module with the listing components (CLAUDE.md already assigns listings and the product card to it), adds a listing metadata builder to `seo`, and extends the content layer and three build scripts. Every component is a server component rendered at build time.

**Internal decomposition:**

```
src/app/[locale]/page.tsx                    rewritten: home = intro + category tiles + selection (≤ 8 available)
                                             + link to the catalog; generateMetadata (keeps its language alternates)
src/app/[locale]/catalog/page.tsx            new: catalog page; empty-catalog note when nothing is visible
src/app/[locale]/catalog/[category]/page.tsx new: category page; generateStaticParams = locales × published
                                             categories, dynamicParams = false (ADR-0002)
src/features/catalog/                        extended module
├── index.ts                                 + exports of the listing components
├── components/product-card.tsx              main photo, name, price (none when sold out), availability Badge;
│                                            the whole card is one Link to the product page
├── components/product-grid.tsx              ordered cards of one listing; first row eager, the rest lazy (§8)
├── components/category-row.tsx              links to every published category, current one marked
├── components/category-tiles.tsx            home tiles: category photo (or fallback) + name
├── components/empty-catalog-note.tsx        "new items are coming" + link to the brand's Instagram profile
└── product-page.tsx                         changed: the category name becomes a Link to its category page (US-06)
src/features/seo/
├── index.ts                                 + export
└── listing-metadata.ts                      title «<page name> — Pundyk Leathercraft», description (category's own or
                                             a fixed text), canonical, share preview image (brand or category photo)
src/lib/content/
├── schema.ts                                product + dateAdded (YYYY-MM-DD, optional); category + image { src, alt? }
├── listing.ts                               new (ADR-0001): pure orderListing(products) and
│                                            publishedCategories(categories, products), used by pages and by the
│                                            address guard per commit; getListing, getHomeSelection, category photo
│                                            + alt fallback chain over the content on disk
├── localize.ts                              CONTENT_DIR read from the environment, default content/ (ADR-0005)
├── index.ts                                 re-exports; getCategories stays for the product page
└── validate.ts                              + rules: dateAdded later than today in Europe/Kyiv (visible products),
                                             category image path and shape; "today" injectable for tests
src/lib/site.ts                              + catalogUrl(locale), categoryUrl(locale, slug)
src/components/site-header.tsx               + link to the catalog page
scripts/check-addresses.ts                   + category lineages and first published addresses, using
                                             publishedCategories over each commit's files (ADR-0003)
scripts/prune-images.ts                      + prune out/images/categories/ by published categories (ADR-0004)
scripts/generate-listing-fixture.ts          new: writes the 200-product fixture to a temporary content root (ADR-0005)
scripts/check-freshness.ts                   + polls the live catalog page as well as the product page (§7, QG-5)
.github/workflows/ci.yml                     + parallel listing-budgets job: fixture build + Lighthouse (ADR-0005)
public/admin/config.yml                      + product dateAdded (date widget, default today); category image with its
                                             own media folder (one commit with the schema and demo content)
public/_headers                              + /images/categories/* short cache, like product photos
public/images/brand/                         fixed brand photo for the catalog and home previews (demo for now)
content/categories/*.json, content/products/*.json, public/images/categories/
                                             demo content: five categories (one with only hidden products, one with
                                             its own photo), dateAdded on demo products
messages/{uk,en}.json                        listing headings, intro, empty note, fixed preview descriptions, labels
lighthouserc.json, e2e/                      listing budgets and specs (§7, §10)
```

**C4 Container (L2):** one container per declared surface (`web-frontend`: the site pages), plus the build-time publication gate and the catalog editor that already exist.

```mermaid
C4Container
    title catalog-browsing — Containers

    Person(follower, "Social follower")
    Person(searcher, "Search visitor")
    Person(owner, "Business owner")

    Container_Boundary(site, "Pundyk catalog site") {
        Container(web, "Site pages", "Next.js static export, React server components", "Home, catalog, category and product pages in uk and en, listings and share previews from the content layer")
        Container(gate, "Publication gate", "Node scripts, build time and CI", "Publication rules incl. future date added, product and category address guard, photo pruning after the build")
        Container(editor, "Catalog editor", "Sveltia CMS static app", "Owner edits products, categories, category photos and dates, commits to GitHub")
    }

    ContainerDb(files, "Content files", "JSON + images in git", "Products, categories, site settings, product and category photos")
    System_Ext(github, "GitHub", "Repository and history, CI check, failure email")
    System_Ext(pages, "Cloudflare Pages", "Build and static hosting")
    System_Ext(instagram, "Instagram", "Bio and Direct links, link previews")
    System_Ext(search, "Search engines", "Crawl listings")

    Rel(follower, web, "Browses listings", "HTTPS")
    Rel(searcher, web, "Opens a listing from search", "HTTPS")
    Rel(instagram, web, "Opens links, fetches share previews", "HTTPS")
    Rel(search, web, "Crawls listings and card links", "HTTPS")
    Rel(owner, editor, "Edits the catalog", "HTTPS")
    Rel(editor, github, "Commits changes", "GitHub API")
    Rel(github, pages, "Triggers build", "webhook")
    Rel(pages, gate, "Runs before rendering and after export")
    Rel(gate, files, "Validates, reads history, prunes photos", "content layer, git")
    Rel(web, files, "Rendered from visible products and published categories", "content layer, build time")
    Rel(github, owner, "Emails failed check", "email")
```

## 6. Runtime view

Two seed flows. Nothing runs at request time except static file serving, so the visitor flow is a sequence of prebuilt pages, and every decision (order, which categories exist, which photos ship) is taken in the build flow. The `sequences` stage completes coverage of every spec §5 AC.

**Critical flow 1: social follower from the bio to a product**

```mermaid
sequenceDiagram
    actor Follower as Social follower
    participant IG as Instagram
    participant Web as Site pages
    Follower->>IG: taps the catalog link in the brand's bio
    IG->>Web: opens the catalog page in the in-app browser
    alt at least one visible product
        Web-->>Follower: category row, then available cards newest first, then sold-out cards
        Follower->>Web: chooses a category in the row
        Web-->>Follower: category page with only that category's visible cards
        Follower->>Web: taps a card
        Web-->>Follower: product page of that product
    else no visible product at all
        Web-->>Follower: note that new items are coming, link to the brand's Instagram
    end
    Follower->>IG: later opens a shared category link
    IG->>Web: requests the category address
    alt category holds a visible product
        Web-->>Follower: category page under the same address, current name
    else category has no visible product
        Web-->>Follower: page-not-found view with no trace of the category
    end
```

**Critical flow 2: owner change → publication or stop**

```mermaid
sequenceDiagram
    actor Owner as Business owner
    participant Editor as Catalog editor
    participant GH as GitHub
    participant CF as Cloudflare Pages
    participant Gate as Publication gate
    participant Web as Site pages
    Owner->>Editor: adds a product, today filled in as its date added
    Editor->>GH: commits the content change
    GH->>CF: triggers a build
    CF->>Gate: checks publication rules, future date added, product and category addresses
    alt any rule broken
        Gate-->>CF: reasons in plain Ukrainian, build fails
        CF-->>CF: keeps the last complete version live
        GH-->>Owner: failed-check email with the reasons (CI job summary)
    else all rules hold
        Gate-->>CF: passes
        CF->>Web: renders home, catalog and published category pages from the ordered listings
        CF->>Gate: prunes photos of hidden products and unpublished categories from the output
        CF-->>Owner: new version live, the product first among available cards
    end
```

### Flows by user story

The `sequences` stage adds one flow per spec §4 user story below the two seed flows. Participants are generic roles mapped to the §5 containers: `ui (site pages)` and `ui (catalog editor)` are the Site pages and Catalog editor containers, `service (build)` is the build with the Publication gate, `data-store (content files)` is the content files in git with their history, and `external-system` is Instagram, a search engine or the hosting. A "persists" note marks what a step writes, for `data-model`. Nothing runs at request time: every `service` step happens during a publication, before the visitor opens a page.

### F1 — US-01: Browse the whole catalog from the bio

```mermaid
sequenceDiagram
    autonumber
    actor U as user (social follower)
    participant X as external-system (Instagram)
    participant P as ui (site pages)
    participant B as service (build)
    participant D as data-store (content files)
    Note over U,D: Precondition: the last publication succeeded and the bio holds the catalog link
    B->>D: reads visible products and published categories
    D-->>B: products with availability, date added and category
    B->>B: orders the listing: available newest first, then sold out
    B->>P: renders the catalog page in uk and en in that order
    Note over B,P: persists the catalog page of the published site version
    U->>X: taps the catalog link in the brand's bio
    X->>P: opens the catalog page in the in-app browser
    alt at least one visible product
        P-->>U: category row, available cards with price, then sold-out cards without price
        U->>P: taps a card
        P-->>U: that product's page
    else no visible product at all
        P-->>U: note that new items are coming, link to the brand's Instagram profile
    end
    opt follower opens the English catalog page
        P-->>U: English interface, Ukrainian names where English ones are empty, same card order
    end
    Note over U,P: Postcondition: every visible product is one tap from the catalog page
```

### F2 — US-02: Understand the brand from the home page

```mermaid
sequenceDiagram
    autonumber
    actor U as user (search visitor)
    participant X as external-system (search engine)
    participant P as ui (site pages)
    participant B as service (build)
    participant D as data-store (content files)
    Note over U,D: Precondition: some categories hold visible products, others hold none
    B->>D: reads visible products and categories in the owner's order
    D-->>B: products, categories and the introduction texts
    B->>B: keeps categories with a visible product, takes up to eight available products in listing order
    B->>P: renders the home page in uk and en
    Note over B,P: persists the home page of the published site version
    U->>X: searches and opens the result
    X->>P: opens the home page
    P-->>U: workshop introduction and a tile for every category with a visible product, in the owner's order
    alt at least one available product
        P-->>U: selection of up to eight available products
    else every visible product is sold out
        P-->>U: no selection block, no heading or gap where it would be
    end
    P-->>U: link to the whole catalog
    Note over U,P: Postcondition: no tile for a category without a visible product
```

### F3 — US-03: Browse one category

```mermaid
sequenceDiagram
    autonumber
    actor U as user (visitor)
    participant P as ui (site pages)
    participant B as service (build)
    participant D as data-store (content files)
    Note over U,D: Precondition: a category page exists only for a category with a visible product
    B->>D: reads categories and visible products
    D-->>B: category name, description and its products
    B->>P: renders one page per published category and locale, only its visible products in listing order
    Note over B,P: persists the category pages of the published site version
    U->>P: opens a category address from a tile, the row, a product page or a shared link
    alt category holds a visible product
        P-->>U: category name and the category row with this category marked
        opt owner wrote a description
            P-->>U: description under the name
        end
        P-->>U: only this category's cards, available newest first, then sold out
        U->>P: taps a card
        P-->>U: that product's page
    else no visible product, or never published
        P-->>U: page-not-found view with no trace of the category
    end
```

### F4 — US-04: Share a listing with a preview

```mermaid
sequenceDiagram
    autonumber
    actor U as user (social follower)
    participant X as external-system (Instagram Direct)
    participant P as ui (site pages)
    participant B as service (build)
    participant D as data-store (content files)
    Note over U,D: Precondition: the wallets category has its own photo, card holders has none
    B->>D: reads category photos and listings
    D-->>B: category photo and its description, else the first listed product's main photo and its description
    B->>P: writes each listing's share title with the brand, description and photo
    Note over B,P: persists the share-preview tags of each listing page
    U->>X: sends the wallets, card holders and catalog links
    X->>P: fetches each page's share preview
    alt category with its own photo
        P-->>X: category name with the brand and the category photo
    else category without a photo
        P-->>X: category name with the brand and the first listed product's main photo
    else catalog or home page
        P-->>X: fixed title and description with the brand photo
    end
    X-->>U: preview cards in the chat
    U->>X: taps a preview
    X->>P: opens the listing at its permanent address
```

### F5 — US-05: New products come first (publication)

```mermaid
sequenceDiagram
    autonumber
    actor O as user (business owner)
    participant E as ui (catalog editor)
    participant D as data-store (content files)
    participant X as external-system (hosting)
    participant B as service (build)
    participant P as ui (site pages)
    Note over O,P: Precondition: the live site holds the last complete version
    O->>E: adds an available product, today in Kyiv time filled in as its date added
    E->>D: commits the product
    Note over E,D: persists product with date added, availability and category
    D->>X: notifies of the new commit
    X->>B: runs the build and the publication gate
    B->>D: reads every product
    B->>B: compares each visible product's date added with today in Kyiv time
    alt a visible product's date added is later than today
        B-->>X: stops the publication, names the product, says the date added cannot be in the future
        X-->>O: live site stays on its last complete version, the reason is ready to show
    else every date added is valid or empty
        B->>B: orders each listing, undated products after dated ones in their group, ties by address
        B->>P: renders home, catalog and category pages
        Note over B,P: persists the new published site version
        B->>X: hands over the output
        X-->>O: new product first among available cards on its category, the catalog and the home selection, no date shown
    end
    opt owner later changes a product to sold out
        Note over B,P: next publication drops it from the home selection and moves it after the available cards, its card says sold out with no price
    end
```

### F6 — US-06: Go from a product to its category

```mermaid
sequenceDiagram
    autonumber
    actor U as user (visitor)
    participant P as ui (site pages)
    participant B as service (build)
    participant D as data-store (content files)
    Note over U,D: Precondition: a published product in the wallets category
    B->>D: reads the product and its category
    D-->>B: category address and name in each locale
    B->>P: renders the category name on the product page as a link to the category page in the same locale
    U->>P: chooses the category name on the product page
    alt product page in Ukrainian
        P-->>U: Ukrainian wallets category page
    else product page in English
        P-->>U: English wallets category page
    end
```

### F7 — US-07: Prepare products and categories in advance

```mermaid
sequenceDiagram
    autonumber
    actor O as user (business owner)
    actor V as user (visitor)
    participant X as external-system (Instagram)
    participant P as ui (site pages)
    participant B as service (build)
    participant D as data-store (content files)
    Note over O,D: Precondition: a hidden product in wallets and a mini bags category whose products are all hidden
    O->>D: saves hidden products and the mini bags category with its photo through the catalog editor
    Note over O,D: persists product hidden flag and category with its photo
    B->>D: reads products and categories
    B->>B: keeps visible products only, publishes a category only when it holds one
    B->>P: renders listings, tiles, rows and previews without the hidden product or mini bags, with no counts
    B->>P: prunes photos of hidden products and of mini bags from the output
    Note over B,P: persists the published site version with no trace of hidden items
    V->>P: opens the home, catalog and category pages
    P-->>V: no card, tile, row entry or count for the hidden product or mini bags
    V->>X: sends listing links
    X->>P: fetches the previews
    P-->>X: preview photos from category, brand or visible product photos only
    V->>P: opens the mini bags address directly
    P-->>V: page-not-found view with no trace of the category
```

### F8 — US-08: Keep shared category links working

```mermaid
sequenceDiagram
    autonumber
    actor O as user (business owner)
    actor F as user (social follower)
    participant E as ui (catalog editor)
    participant D as data-store (content files)
    participant B as service (build)
    participant P as ui (site pages)
    Note over O,P: Precondition: a category page is already published and its link is in the bio
    alt owner renames the category
        O->>E: changes the category name
        E->>D: commits the new name, address unchanged
        Note over E,D: persists category name
        B->>D: reads categories and the history of first published addresses
        B->>P: renders the category page under the same address with the new name
        Note over B,P: persists the new published site version
        F->>P: opens the shared link
        P-->>F: category page with the new name
    else owner changes the address, or a new category with a visible product reuses a published one
        O->>E: changes the address or creates the new category
        E->>D: commits the change
        Note over E,D: persists category under the new address
        B->>D: reads the history of first published category addresses
        D-->>B: the address was first published for another category, or this category had another
        B-->>O: stops the publication, says a category's address never changes after first publication and is never given to another category
        Note over B,P: live site stays on its last complete version, the follower's link keeps working
    end
```

**Coverage of spec §4 and §5:**

| Spec item | Shown in |
|---|---|
| US-01 · AC-01 | F1 main branch |
| US-01 · AC-14 | F1 `opt` English catalog page |
| US-01 · AC-12 | F5 `opt` product changed to sold out |
| US-01 · empty catalog (listing rule) | F1 `else` branch |
| US-02 · AC-02 | F2 main branch |
| US-02 · AC-13 | F2 `else` branch |
| US-03 · AC-03 | F3 main branch, description `opt` |
| US-04 · AC-04 | F4, its three photo branches |
| US-05 · AC-05 | F5 `else` branch |
| US-05 · AC-06 | F5 `alt` branch |
| US-05 · AC-07 | F5 ordering step |
| US-06 · AC-08 | F6 |
| US-07 · AC-09 | F7, and F3 `else` branch |
| US-08 · AC-10 | F8 `else` branch |
| US-08 · AC-11 | F8 `alt` branch |

Every user story has a flow and every acceptance criterion has a flow or branch; none is marked non-runtime.

**Flagged by `sequences` (no ADR written):**

- Participants map one to one to the §5 containers, so no new building block is needed. The two seed flows above name concrete systems (Instagram, GitHub, Cloudflare Pages) and are left as `design` wrote them.
- How a stop reason (F5, F8) reaches the business owner is still the product-page spec's open question; the flows only show that the reason is ready to show.
- What `data-model` should note from the persist steps: product `dateAdded` and the hidden flag, category `image` with its own description, category address lineage read from git history (ADR-0003). There is no database, so these are content-schema fields, not indexes.

## 7. Deployment view

No new deployment unit. Cloudflare Pages builds every push to the default branch and serves `out/` from its edge network; the publication gate (now with the date rule and the category address guard) runs before rendering and the photo pruning after export, in both the Cloudflare build and CI, exactly as product-page ADR-0001 set up. A failed build keeps the previous deployment live. Listing pages are ordinary prebuilt HTML under `/<locale>/`, `/<locale>/catalog/` and `/<locale>/catalog/<category>/`, so they inherit the HTML cache rule (revalidate on every request); category photos get the short photo lifetime (ADR-0004). CI gains a parallel `listing-budgets` job that builds a generated 200-product catalog and checks the listing budgets on it ([ADR-0005](./adr/0005-check-listing-budgets-on-a-generated-200-product-build-in-ci.md)).

**Monitoring:**
- Build status: the Cloudflare Pages deployment list; CI result and job summary on GitHub (the failure email names the reasons, product-page ADR-0001).
- Lighthouse (mobile) in the main CI job on the built `/uk/`, `/uk/catalog/` and one category page: LCP, transfer size, accessibility and SEO against spec §6; in the `listing-budgets` job on the 200-product catalog page and one category page: LCP and transfer size.
- Freshness: `scripts/check-freshness.ts` (the existing `freshness` job) also polls the live catalog page for the pushed commit id, so publication latency is recorded for listings too (spec §6).
- The external uptime monitor stays on one product page; listings share the same host.

**Scaling thresholds:**
- Up to 200 visible products on one catalog page within the §6 budgets, checked on every push (ADR-0005). At 150 visible products, decide on paging, filters or sorting (spec §8 question, owner: developer).
- Cloudflare free plan: 500 builds per month, unchanged by this step (listings are rebuilt in the same build as product pages).
- Build time grows with products × locales × photo variants; category photos add one set per category. Above 10 minutes the 10-minute worst-case publication latency is at risk (product-page §7), so cache optimized images between builds.

## 8. Crosscutting concepts

| Concept | Convention | Where defined |
|---|---|---|
| Content access | Only `src/lib/content/` reads `content/**`. Listings, the published-category set, the home selection and the category photo fallback come from its functions; public functions never return hidden products or categories without a visible product | architecture map §Conventions; product-page ADR-0002; ADR-0001 |
| Validation / errors | Errors happen at build time only. Publication rules produce plain-Ukrainian reasons naming the product (or category) and the field; any reason fails the build. New: a visible product's `dateAdded` later than today in Europe/Kyiv; a category `image` outside `/images/categories/` | product-page ADR-0001; §4 D; ADR-0004 |
| Addresses | Product address = file name, fixed at creation (product-page ADR-0003). Category address = file name, frozen at its first publication, never reused (ADR-0003). Paths `/<locale>/catalog/` and `/<locale>/catalog/<category>/` (ADR-0002) | ADR-0002, ADR-0003 |
| Listing order | One `orderListing`: available before sold out, `dateAdded` descending, undated last in its group, ties by address ascending. Dates compare as `YYYY-MM-DD` strings; "today" is `Intl.DateTimeFormat` with `timeZone: 'Europe/Kyiv'`, injectable in tests. Category order: owner `order`, ties by address. Locale-independent | ADR-0001; §4 D |
| Internationalisation | Every listing exists in `uk` and `en`; labels, intro, empty note and fixed preview texts in `messages/{uk,en}.json`; an empty English name or description shows the Ukrainian text (only via `resolveLocalized`) | repo ADR-0004; CLAUDE.md |
| Accessibility / alt text | Card photos use the product photo's alt fallback (photo description → product name). Category photo alt: photo description in the page's language → Ukrainian photo description → category name in the page's language → Ukrainian category name. Without a category photo, the tile and preview use the first listed product's main photo with its own alt | spec §5 Category photo, §6 |
| SEO metadata | Every listing sets title «<page name> — Pundyk Leathercraft», a description (category's own or a fixed interface text), canonical and a share preview image (fixed brand photo for home and catalog, category photo or fallback for a category). Language alternates only on the home page, where they already exist; the rest in roadmap step 6 (deviation, §2) | spec §5 Share preview; `src/features/seo/` |
| Photos / page weight | Card and tile photos go through next-image-export-optimizer with `sizes` matching the grid; the first row is loaded eagerly (the first card's photo with high fetch priority, the likely LCP element), every other card photo uses `loading="lazy"`; a fixed aspect ratio reserves space, so there is no layout shift. The exact eager count per width is fixed in `screens` / `tasks` and checked by ADR-0005 | spec §6; ADR-0005 |
| No counts | No listing, tile, row or preview shows how many products exist | spec §3, §6.1 |
| Output encoding | Names, descriptions and photo descriptions are rendered as text by React; no raw HTML insertion | spec §6.1 |
| Client code | None in this feature: listings, tiles and the category row are server-rendered links | architecture map §Frontend |
| Caching | HTML revalidates on every request; hashed assets immutable; product and category photos `max-age=600` with `stale-while-revalidate` | §7; ADR-0004 |
| Authentication / logging / events | N/A: no sign-in, no runtime server, no events. Build and CI logs are the record | — |

## 9. Architecture decisions

| # | Title | Status | Section |
|---|---|---|---|
| 0001 | Derive listings and published categories in the content layer | Accepted | §4 |
| 0002 | Serve the catalog and categories under a `catalog` segment | Accepted | §4 |
| 0003 | Use the category file name as the frozen address and extend the git address guard | Accepted | §4 |
| 0004 | Store category photos in their own folder and prune unpublished ones after the build | Accepted | §4 |
| 0005 | Check listing budgets on a generated 200-product build in CI | Accepted | §7 |

ADR files live under `docs/features/catalog-browsing/adr/NNNN-<title>.md`. Repo-wide decisions this feature builds on live in [`docs/adr/`](../../adr/); the product-page decisions it extends live in [`../product-page/adr/`](../product-page/adr/).

## 10. Quality requirements

Each §1 goal expanded into a scenario; quoted targets are verbatim from spec §6.

**QG-1. Visibility integrity**
- **When:** the catalog holds a hidden product in a published category and a category whose only products are hidden (spec AC-09), and a publication runs.
- **Then:** no card, tile, category-row entry, share-preview photo or count reveals the hidden product or the empty category; the empty category's address serves the page-not-found view with no trace of it; none of its photos, nor the hidden product's photos, is present in the published output.
- **How verify:** unit tests over the content-layer functions (published categories, listings, home selection, photo fallback) with hidden fixtures; a build test that scans `out/` for the hidden product's address and photo names and the empty category's address, name and photo names and finds none; an e2e test that opens the empty category's address in both languages and gets the page-not-found view; a test that no listing renders a number of products.

**QG-2. Link permanence**
- **When:** after a category has been published, the owner renames its file, or a new category takes a published category's address and gets a visible product, and a publication runs; or the owner renames only the category's name (spec AC-10, AC-11).
- **Then:** in the first two cases "the publication is stopped, the live site stays on its last complete version", with a plain-Ukrainian reason saying a category's address never changes after its first publication and is never given to another category; in the third the same address opens the page with the new name. Correcting an address before first publication, and reusing an address while the new category holds no visible product, never stop a publication.
- **How verify:** tests on a scratch git repository for the category guard: rename after publication stops; reuse with a visible product stops; reuse while empty or all-hidden passes; rename before first publication passes; empty-then-refill keeps the address; title rename passes; missing history fails closed. An e2e test that the catalog page is served at `/uk/catalog/` and `/en/catalog/` and each published category at `/<locale>/catalog/<address>/`.

**QG-3. Mobile speed at catalog scale**
- **When:** a visitor opens the home, catalog or a category page on a phone, including a catalog page holding 200 visible products.
- **Then:** Largest Contentful Paint "≤ 2.9 s"; first-view page weight "≤ 500 KB on each listing page; photos below the first screen load only as the visitor scrolls"; held at "200 visible products on the catalog page" (spec §6).
- **How verify:** Lighthouse mobile in the main CI job on the built `/uk/`, `/uk/catalog/` and one category page (largest-contentful-paint and total-byte-weight assertions), and in the `listing-budgets` job on the generated 200-product catalog and one category page (ADR-0005); an e2e check that card photos after the first row carry `loading="lazy"`. Real-user field data once indexed.

**QG-4. Stable listing order**
- **When:** the catalog is published twice with unchanged content.
- **Then:** "Two publications of unchanged content give the same card order on every listing and the same category order in the tiles and rows, in both languages" (spec §6), following the §5 order rules (available first, newest date added first, undated after dated, ties by address).
- **How verify:** a content test in CI that runs the listing functions twice over the demo content and over the generated 200-product fixture, in `uk` and `en`, and asserts identical sequences; unit tests for each order rule, including AC-07 (undated) and AC-12 (sold out moves after available).

**QG-5. Publication latency**
- **When:** the business owner changes a product (adds one, or marks one sold out) and saves.
- **Then:** every listing shows the change within "≤ 5 min median, ≤ 10 min worst, the same as the product page" (spec §6).
- **How verify:** "The product page's publication check, extended to the catalog page": the `freshness` CI job polls the live catalog page with caching bypassed until it serves the pushed commit id and records the latency.

**QG-6. Accessible and searchable listings**
- **When:** any listing is built, in either language.
- **Then:** "Lighthouse accessibility score ≥ 95; every card photo and category tile has alt text in the page's language", and "Lighthouse SEO score = 100 on the home, catalog and category pages", with a title, a description, a stable address and crawlable links to every listed product (spec §6).
- **How verify:** Lighthouse in CI on the three listing pages (accessibility and SEO category assertions); a content-schema test plus an e2e check that every card and tile image on the `uk` and `en` listings has non-empty alt text following the §8 fallback chain; an e2e check that every visible product's page address is linked from the catalog page.

**QG-7. Date added never in the future**
- **When:** a visible product's date added is a day after the day of publication in Kyiv time, and the catalog is published (spec AC-06).
- **Then:** "the publication is stopped, the live site stays on its last complete version", and the reason names the product and says that the date added cannot be in the future; a product saved just after midnight Kyiv time with today's date is never treated as future.
- **How verify:** unit tests of the rule with an injected "today", including the 23:59/00:01 boundary in `Europe/Kyiv` and a hidden product with a future date (not checked); a CI test that runs the gate on a future-dated fixture and asserts a non-zero exit and the reason in the job summary.

## 11. Risks and technical debt

| Risk / debt | Severity | Mitigation | Owner |
|---|---|---|---|
| Deleting or merging a category while visible products still point to it stops every publication, including urgent sold-out updates (product-page AC-09); a deleted *published* category recreated at the same address with different content is also stopped by the guard (ADR-0003) | Medium | Spec §8 question, due before `sdd:specify` of roadmap step 7: the editor should prevent deleting a published or non-empty category. Until then the failure email names the reason and restoring the old file clears it | developer |
| The home page's first view holds the intro, up to five category tiles and the first selection cards; with category photos it may exceed the 500 KB first-view budget on mobile | Medium | Tiles and cards use small optimizer variants via `sizes`; only the first row is eager (§8); Lighthouse total-byte-weight on `/uk/` fails CI if it is exceeded (QG-3) | developer |
| The editor's date widget may save a time or a different format, or default "today" from a browser clock east of Kyiv, so a fresh product could be stopped as "future" near midnight | Medium | Configure the widget to save `YYYY-MM-DD` only; the schema accepts only that shape and the reason tells the owner what to set; verify the widget's output and default during implement, and again in roadmap step 7 | developer |
| The category guard adds history work to every build (checking which products pointed to a category at each commit); the Cloudflare clone may be shallow | Medium | Same fail-closed behaviour and history fetch as the product guard (product-page ADR-0003); watch build time against the 10-minute threshold (§7) | developer |
| Instagram and messengers keep their own copy of a listing preview, so a preview made before a product was hidden can still show its photo | Low | Accepted residual risk (spec §6.1): home and catalog use the fixed brand photo, categories their own photo where set, so previews rarely show a single product | developer |
| `CONTENT_DIR` set by mistake in a production build would publish the wrong content | Low | Only the `listing-budgets` CI job sets it; the Cloudflare build configuration does not; the publication gate still validates whatever it reads (ADR-0005) | developer |
| `docs/architecture-map.md` is stale (reflects `a531777`, before the scaffold); design read the code directly | Low | Run `/sdd:survey` to refresh the map before the next feature's design | developer |
| Spec §8 questions left open for later steps: brand preview photo and home intro text (before real launch), paging/filters at 150 visible products, forwarding a changed category address (before step 6), cookie-free visit analytics (before real launch); demo pages indexed before launch (product-page question, step 8) | Medium | Tracked in spec §8 with owner and due. None blocks this design; defaults are in place (demo photo, intro paraphrasing the bio, no paging, no forwarding, no analytics) | developer |

**Accepted debt (acceptable in v1, plan to fix later):**
- Correcting a category address before its first publication means renaming the category file. Whether the catalog editor can rename an entry is decided in roadmap step 7; until then the developer renames the file, or the owner deletes and recreates the still-unpublished category. The guard already allows both (ADR-0003). — owner: developer
- No forwarding for a changed published category address: the guard stops the publication instead (spec AC-10, §8). — owner: developer
- The catalog and category pages have no language alternates, structured data or sitemap entries until roadmap step 6 (§2 deviation). — owner: developer

## 12. Glossary

Domain terms are canonical in [`CONTEXT.md`](../../../CONTEXT.md): availability, business owner, catalog, catalog editor, catalog page, category, category address, category page, category photo, date added, hidden product, home page, listing, product card, publication, search visitor, share preview, social follower, visitor. Technical terms used in this document:

| Term | Meaning |
|---|---|
| Published category | A category that holds at least one visible product in the content being built. Only published categories get a page, a tile, a category-row entry and published photos (ADR-0001) |
| First published address | The file name a category had at the first commit on the deployed branch that passed the publication gate while a visible product pointed to it; frozen from then on (ADR-0003) |
| Listing order | The order every listing uses: available before sold out, newest date added first, undated after dated, ties by address (ADR-0001) |
| Publication gate | The validation step that runs before rendering in the Cloudflare build and in CI; any broken publication or address rule stops the publication (product-page ADR-0001) |
| Photo pruning | The post-build step that deletes from `out/` every product photo no visible product uses and every category photo no published category uses (ADR-0004) |
| Listing fixture | The generated 200-product content set the `listing-budgets` CI job builds to check the §6 budgets (ADR-0005) |
| Kyiv day | The calendar day in the `Europe/Kyiv` time zone when the gate runs; the reference for "date added cannot be in the future" (§4 D) |

New terms not yet in CONTEXT.md — candidates for a `/sdd:glossary` pass: *published category*, *first published address* (the CONTEXT.md entries for Category address and Category page already describe the rule in plain words).
