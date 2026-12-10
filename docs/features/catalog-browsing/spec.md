---
status: Draft
owner: "developer (idea author)"
reviewers: ["Tech Lead", "Security Lead"]
updated_at: "2026-12-05"
feature_size: "M"
---

# Spec — catalog-browsing

> **Glossary:** [CONTEXT](../../../CONTEXT.md)
> **Reference module / docs / channels used:** [`docs/idea-brief.md`](../../idea-brief.md) §2–§8, [`docs/roadmap.md`](../../roadmap.md) step 3, [`docs/architecture-map.md`](../../architecture-map.md) §Constraints, [`docs/design-system.md`](../../design-system.md), the shipped [`product-page` spec](../product-page/spec.md) and [`visual-identity` spec](../visual-identity/spec.md), and the brand's public Instagram profile header (`instagram.com/pundyk_leathercraft`, read 2026-12-05: bio and highlight titles).

## 1. Context

The workshop sells only through Instagram (about 700 followers), and its Threads and TikTok pages
draw little traffic (owner-reported, idea brief §2). Product pages now exist (roadmap step 2), but
nothing lists them. A **social follower** who asks "what else do you have?" can only be pointed at
the feed, and the brand's bio currently links nowhere on the site. A **search visitor** who lands
on the home page sees a "catalog coming soon" placeholder, and search engines reach product pages
only through links that do not exist yet. The brief names "a structured catalog that can be given
as a link instead of the Instagram feed" as half of the problem (§2).

Why now: this is roadmap step 3. The look (step 9) is in place, so the listings are built once in
the final style. Every page type must exist before the English version (step 5), the search layer
(step 6) and the live preview (step 8), and the developer wants to show the business owner a site
that can be browsed, not a single product page (idea brief §4, §7).

Committed approach: three kinds of listing, built from one product card. The **home page**
introduces the workshop, shows a tile for every category and a short selection of available items,
and links to the whole catalog. The **catalog page** lists every visible product. Each **category
page** lists the products of one category. Every listing puts what can be bought or ordered first,
newest first, and sold-out items after them. Visitors get no filters or sorting, because
categories are enough for tens of items. The catalog and every category have a permanent address
and their own share preview, so the business owner can put the catalog link in the Instagram bio
and send a category link in Direct. The direction is grounded in three findings. First, the
researcher found no comparable shop that makes its own category-organised catalog the Instagram
bio link: Ukrainian leather shops leave Instagram as a footer link, and Instagram-first makers send
bio traffic to a flat list of links to a marketplace (RESEARCH_LIMITED: several sites could not be
fetched). Second, the adversarial review's sharpest vector was a broken bio link: category
addresses were not protected the way product addresses are, so this spec freezes them. Third,
success means a follower reaches any visible product from the bio link in two taps and never meets
an empty page or a hidden product on the way.

Traceability:
- Constraints carried from idea brief §5: no checkout, SEO mandatory, Ukrainian primary with English translation, the owner edits the catalog without the developer.
- Owner decisions (deep-dive, 2026-12-05): home as a showcase (intro + category tiles + selection); sold-out items stay listed after available ones; in stock and made to order are one group; no visitor filters or sorting; no share button, only stable addresses with previews; frozen category addresses; categories without visible products are not shown; each category may have its own photo, with a brand photo for the catalog and home previews.
- Date added: the owner first declined a date-added feature, then confirmed that a date added is needed to order listings but must not be shown to visitors (2026-12-05).
- The category names (wallets, card holders, shoppers, mini bags, glasses cases) come from the profile's highlights and post groups (product-page spec). The home intro on demo data paraphrases the bio: handmade accessories of natural leather, name embossing, free gift wrapping.
- Research sources (fetched 2026-12-05): dagaz.in.ua, sandr.ua, galenleather.com/pages/lead-time, linktr.ee/diani.leather; search snippets only for fieldandsupply.com and stash-co.com. Not fetched: wili.com.ua (empty), the Etsy shops, pinkoi, dms-leather.

## 2. Goals

- A social follower given one link sees the whole current catalog, with what can be bought first, and reaches any product from it without the Instagram feed.
- A search visitor who lands on the home page understands what the workshop makes and how buying works, and every listing page is an indexable entry point to the products.
- The business owner keeps the listings current with no extra step: adding, selling out or hiding a product updates every listing on the next publication, and shared catalog and category links keep working.

## 3. Non-goals

- Visitor filters, sorting or search on the site. Categories are enough for tens of items; revisit if the catalog grows to hundreds (§8).
- Paging or "load more". All visible products of a listing are on one page at this catalog size (§6 sets the limit).
- A share button. Instagram and phone browsers already share a link; this step gives listings stable addresses and share previews instead.
- Showing the date added, item counts or "new" badges to visitors. The date only orders listings (owner decision), and counts are a way to leak hidden products.
- The sitemap, language alternates and rich search-result data for listings. Those are roadmap step 6; this step gives each listing its own title, description, stable address and share preview, as the product page did.
- The editing screens. That is roadmap step 7; it inherits the new owner-editable values from this spec (date added, category photo) and the frozen category address.

## 4. User stories

The developer role has no story here on purpose: the developer builds the listings and does not use them.

### US-01: Browse the whole catalog from the bio

**As a** social follower
**I want** the catalog link from the brand's Instagram bio to show every product, with what I can buy or order first
**So that** I can see the whole range without scrolling the feed

### US-02: Understand the brand from the home page

**As a** search visitor
**I want** the home page to tell me what the workshop makes and show its categories and a few available items
**So that** I understand the brand and where to go next

### US-03: Browse one category

**As a** visitor
**I want** a page for each category with only its products
**So that** I can look at, say, all wallets at once

### US-04: Share a listing with a preview

**As a** social follower
**I want** a catalog or category link sent in Instagram to show a preview with its name and a photo
**So that** I know what I'm opening

### US-05: New products come first

**As a** business owner
**I want** a product I add to appear near the top of its listings, ordered by a date added that visitors never see
**So that** followers find new work first without me rearranging anything

### US-06: Go from a product to its category

**As a** visitor
**I want** the product page to link to its category
**So that** I can see similar items without going back to the start

### US-07: Prepare products and categories in advance

**As a** business owner
**I want** to prepare products and even a whole new category hidden
**So that** nothing about them shows on the site (no card, tile, count or preview) until I reveal them

### US-08: Keep shared category links working

**As a** business owner
**I want** a category's address to stay the same once it is published
**So that** the links I put in my bio and stories keep working even if I rename the category

## 5. Acceptance criteria

### Listing rules (apply to every AC below)

- **Listings** are the home page's selection, the catalog page and the category pages. They show only visible products: a hidden product never appears in any listing, tile, preview or navigation, and nothing on the site counts products.
- **Order:** available products (in stock and made to order together) come first, then sold-out products. Within each group, the newest date added comes first. A product without a date added goes after the dated ones in its group. Products with the same date, or with none, follow their page addresses in alphabetical order. The order is the same in Ukrainian and English and the same across publications when nothing changed.
- **Date added** is a day the business owner can set on each product. The catalog editor fills in the day the product is created, and the owner may change it, for example to the day a hidden product is revealed. It only orders listings and is never shown to visitors. A date later than the day of publication is an input mistake. Both days are calendar days in Kyiv time, so a product saved just after midnight never counts as added in the future.
- **Product card:** the main photo, the product name, the price in hryvnias, and the availability label (in stock / made to order / sold out). A sold-out card has no price. The whole card opens the product page.
- **Catalog page:** every visible product on one page, with no paging, filters or sorting for the visitor. If no product is visible at all, the page shows a short note that new items are coming and a link to the brand's Instagram profile instead of an empty list.
- **Category page:** the category name, its description when the owner wrote one, and the visible products of that category. A category with no visible product has no page, no tile and no navigation entry until a visible product appears in it; its address stays reserved for it.
- **Home page:** a short introduction to the workshop (handmade leather accessories, name embossing, free gift wrapping, buying through Instagram), a tile for every category that has a visible product in the owner's category order, a selection of up to eight available products in listing order, and a link to the whole catalog. When no product is available, the selection is left out and everything else stays.
- **Category photo:** each category may have one photo set by the owner, with an optional photo description of its own, separate from the category's description. The photo's text alternative is, in order: the photo description in the page's language, the Ukrainian photo description, the category name in the page's language, the Ukrainian category name. A category tile and the category's share preview use the photo; without it, they use the main photo of the first product in that category's listing, with that photo's own description. The photos of a category without a visible product are absent from the published site, as hidden products' photos are.
- **Share preview:** every listing page has a title of the form «<page name> — Pundyk Leathercraft», a description, and a photo. A category page's description is the category's own description, or a fixed interface text when the owner wrote none; the catalog and home pages use fixed interface texts. The catalog and home pages use one fixed brand photo; a category page uses its category photo as above.
- **Category address:** the owner sets it when creating the category and may correct it until the category is first published (the first publication in which it holds a visible product). From then on it never changes, it comes back unchanged if the category is emptied and filled again, and it is never given to another category. Renaming a category does not change its address. Like a hidden product, a category without a visible product never stops a publication: an address it reuses is only checked once it gets its first visible product.
- **Navigation:** the site header links to the catalog page. The catalog page and every category page show a row of links to the categories above the cards, with the current category marked; the row holds the same categories in the same order as the home page's tiles. The product page's category name becomes a link to that category's page. These tiles and rows are the only category navigation.
- **Category order:** the owner's category order; categories with the same order follow their addresses alphabetically, in both languages.
- **Language:** every listing exists in Ukrainian and English. On English pages the interface is English, and any empty English field (product name, category name or description) shows the Ukrainian text instead.

### AC-01 (US-01) — happy path

**Given** the catalog holds two products in stock, one made to order and one sold out, each with a different date added
**When** a social follower opens the catalog page from the link in the brand's bio
**Then** the follower sees four cards: the three available products first, newest date added first, then the sold-out one; each card shows the main photo, name and availability label, the available ones show their price in hryvnias, the sold-out one shows no price, and tapping a card opens that product's page

### AC-02 (US-02) — happy path

**Given** the catalog holds visible products in three of its five categories, and ten of them are available
**When** a search visitor opens the home page
**Then** the visitor sees the workshop introduction, three category tiles in the owner's category order, eight available products in listing order, and a link to the whole catalog, and no tile for the two categories without visible products

### AC-03 (US-03) — happy path

**Given** a category with a description holds three visible products, one of them sold out, and other categories hold more products
**When** a visitor opens that category's page
**Then** the visitor sees the category name, its description and exactly those three cards, the two available ones first and the sold-out one last, and no product from another category

### AC-04 (US-04) — happy path

**Given** the owner gave the wallets category its own photo, and the card holders category has none
**When** a social follower sends the links to both category pages and to the catalog page in Instagram Direct
**Then** the wallets preview shows the category name with the brand and the category photo, the card holders preview shows the main photo of the first product in that category's listing, and the catalog preview shows the brand photo

### AC-05 (US-05) — happy path

**Given** the owner adds a new available product to the wallets category, and the catalog editor fills in today as its date added
**When** the change is published
**Then** the product appears first among the available products of the wallets page and of the catalog page, and first in the home page's selection, and no page shows its date added

### AC-06 (US-05) — error

**Given** the owner sets a visible product's date added to a day after the day of publication
**When** the catalog is published
**Then** the publication is stopped, the live site stays on its last complete version, and the reason names the product and says that the date added cannot be in the future, ready to be shown to the business owner (how it reaches the owner is the product-page spec's open question)

### AC-07 (US-05) — happy path

**Given** a visible product without a date added, in a category whose other available products all have one
**When** the catalog is published
**Then** the publication completes and the product appears after the dated available products of its listings and before the sold-out ones

### AC-08 (US-06) — happy path

**Given** a published product in the wallets category
**When** a visitor on its product page chooses the category name
**Then** the wallets category page opens, in the same language as the product page

### AC-09 (US-07) — authorization

**Given** the owner keeps a hidden product in the wallets category and a new category, mini bags, whose only products are hidden
**When** any visitor opens the home, catalog and category pages, sends their links in Instagram, or opens the mini bags category's address directly
**Then** no card, tile, navigation entry, preview photo or count reveals the hidden product or the mini bags category, and the mini bags address shows the site's "page not found" view with no trace of the category, and none of the mini bags photos is published, because hiding means withholding even the fact that it exists

### AC-10 (US-08) — domain invariant

**Given** a category whose page has already been published
**When** the owner changes that category's address, or gives a new category an address another category has already published and makes a product in that new category visible, and the catalog is published
**Then** the publication is stopped, the live site stays on its last complete version, and the reason says that a category's address never changes after its first publication and is never given to another category, ready to be shown to the business owner

### AC-11 (US-08) — domain invariant

**Given** a published category that a social follower has the link to
**When** the owner renames the category and the change is published
**Then** the follower's link still opens the category page, which now shows the new name

### AC-12 (US-01) — cross-context

**Given** an in-stock product shows on the home page's selection, its category page and the catalog page
**When** the owner changes it to sold out and the change is published
**Then** the product leaves the home page's selection, moves after the available products of its category page and of the catalog page, and its card there shows «sold out» with no price, matching its product page

### AC-13 (US-02) — happy path

**Given** every visible product in the catalog is sold out
**When** a visitor opens the home page
**Then** the visitor sees the introduction, the category tiles and the link to the whole catalog, with no selection block and no empty space or heading left where it would be

### AC-14 (US-01) — happy path

**Given** a visible product and a category with Ukrainian names only, no English ones
**When** a visitor opens the English catalog and category pages
**Then** the interface text is English, the product card and the category tile show the Ukrainian names instead of empty text, and the order of the cards is the same as on the Ukrainian pages

## 6. Non-functional requirements

| Aspect | Target | Measurement |
|---|---|---|
| Page speed: Largest Contentful Paint, mobile, on the home, catalog and one category page | ≤ 3.5 s (was ≤ 2.9 s, the product page's budget; raised 2026-12-10 by the owner's side when the real bag photos and the four workshop frames made the home page measure 2.80–2.97 s locally) | Lighthouse mobile run on the built pages in CI; real-user field data once indexed |
| First-view page weight (HTML, styles, scripts and the photos in the first screen) | ≤ 500 KB on each listing page; photos below the first screen load only as the visitor scrolls | Lighthouse transfer-size audit in CI |
| Listing size the budgets must hold at | 200 visible products on the catalog page; at that size the LCP budget is ≤ 3.5 s (decided 2026-12-05, [ADR-0005](adr/0005-check-listing-budgets-on-a-generated-200-product-build-in-ci.md) amendment), the weight budget stays 500 KB | CI run of the two checks above against a generated 200-product fixture |
| Accessibility | Lighthouse accessibility score ≥ 95; every card photo and category tile has alt text in the page's language | Lighthouse in CI + content-schema check |
| On-page search basics (title, description, stable address, crawlable links to every listed product) | Lighthouse SEO score = 100 on the home, catalog and category pages | Lighthouse in CI |
| Publication latency (owner change → what every listing shows) | ≤ 5 min median, ≤ 10 min worst, the same as the product page | The product page's publication check, extended to the catalog page |
| Order stability | Two publications of unchanged content give the same card order on every listing and the same category order in the tiles and rows, in both languages | Content test in CI |

## 6.1 Security / privacy

- **Data classification:** public. Every listing shows only what is already public on product pages. The date added and hidden products are internal.
- **Personal data touched:** none. Listings collect nothing; sharing happens in Instagram or the visitor's browser, outside the site.
- **AuthZ/AuthN impact:** no sign-in and no new capability. The one visibility rule from the product page extends to listings: visitors see only products that are not hidden, and a category only when it holds a visible product (AC-09). Only the business owner changes products and categories, through the catalog editor (roadmap step 7).
- **Abuse cases:**
  - Hidden-product leak through listings: a card, a category tile, a preview photo, a count or a category page could reveal a product or a category the owner is preparing. The response is to hide its existence: listings are built from visible products only, the site shows no counts, and an empty category has no page (AC-09).
  - Stale share preview: Instagram and messengers keep their own copy of a link preview, so a preview made while a product was visible can still show its photo after the owner hides it. The site cannot recall those copies. The response is the category photo and the fixed brand photo for the catalog and home, so previews rarely show a single product; the residual risk is accepted.
  - Broken shared link: a renamed or re-addressed category would break the link in the bio and in search results. The response is the frozen category address (AC-10, AC-11).
  - Markup injection through text fields: category names, descriptions and photo descriptions are shown as plain text, as product fields already are.
  - Demo data indexed as the real brand: the listings multiply the demo pages a search engine could index before the business owner agrees. The response is the product-page spec's open question on keeping the preview out of search until launch.
- **Security review:** N/A. No sign-in, personal data or visitor input is added; the only access rule is the existing hidden-product rule, extended to listings and checked by content tests.

## 7. Metrics / KPIs

- **Products reachable from the bio link:** the share of visible products a visitor reaches from the catalog page in one tap. Baseline: 0% (no catalog page). Target: 100% at every publication. Checked in CI.
- **Indexed listing pages:** the share of the home, catalog and category pages indexed by the main search engine. Baseline: 0. Target: 100% within 30 days of the real launch. Search-engine webmaster console.
- **Direct conversations started from the site (context only):** the product-page KPI (≥ 10 per month within 90 days of the real launch) is expected to grow once listings exist, but without visit analytics (§8) conversations that came through a listing cannot be told apart, so this feature is not judged by it.
- **Catalog link in the bio:** the business owner puts the catalog page's link in the brand's Instagram bio. Baseline: no site link in the bio (2026-12-05). Target: in place within 7 days of the real launch.

## 8. Open questions

- [ ] What brand photo do the catalog and home previews use, and what does the home introduction say? Default now: a demo photo and an introduction paraphrasing the Instagram bio. — owner: developer (asks the business owner), due: before the real launch (roadmap step 10)
- [ ] How is the owner kept from deleting or merging a category while visible products still point to it, which stops every publication (product-page AC-09), including sold-out updates? Default now: the publication stops and the developer receives the failure notice. — owner: developer, due: before `sdd:specify` of roadmap step 7 (owner editing)
- [ ] When do listings need paging, filters or sorting? Default now: none; one page per listing within the §6 budgets. — owner: developer, due: when the catalog passes 150 visible products
- [ ] If a published category's address must change after all, should the old address forward to the new one? Default now: no; the address is frozen without exception (AC-10), and any future change would need forwarding decided here first. — owner: developer, due: before `sdd:specify` of roadmap step 6 (SEO layer)
- [ ] Should the site add simple cookie-free visit analytics to measure how many visitors arrive from the bio link and which listings they open? Default now: no analytics; traffic is judged through Direct conversations (§7). — owner: developer, due: before the real launch (roadmap step 10)
- [ ] Review 2026-12-05 F1: with no visible product, `catalog/[category]` and `products/[slug]` return no static params, so the `output: export` build fails and the "new items are coming" catalog (§5 Catalog page, empty) can never be published; hiding the last product leaves the previous version live. Default now: the catalog always holds at least one visible product. — owner: developer, due: before the real launch (roadmap step 10)
- [ ] Review 2026-12-05 F2: AC-05 "date added is never shown" is asserted on cards only; no e2e scans the built product pages and page payloads for a visible product's `dateAdded`. Default now: behaviour is correct (checked by hand in `out/`). — owner: developer, due: before `sdd:specify` of roadmap step 5 (English version)
- [ ] Review 2026-12-05 F3: AC-14 lacks a test for the Ukrainian product-name fallback on an English card and for the category tile text on `/en/`. Default now: covered only by the general `resolveLocalized` test. — owner: developer, due: before `sdd:specify` of roadmap step 5 (English version)
- [ ] Review 2026-12-05 F5: the CI "Generate the 200-product fixture" step (`.github/workflows/ci.yml:54`) takes its exit status from `echo`, so a failing generator leaves `CONTENT_DIR` empty, `contentDir()` falls back to the demo content and the 200-product budget passes without the fixture. Default now: the generator is expected not to fail. — owner: developer, due: before the next schema change to `src/lib/content/schema.ts`
- [ ] Review 2026-12-05 F6: the address guard replays past commits with today's Kyiv date instead of the commit date (`scripts/check-addresses.ts:227`), so a commit once rejected for a future `dateAdded` later counts as published and can report a false rename or reuse that blocks every publication. Default now: unlikely; the developer clears it by hand if it happens. — owner: developer, due: before `sdd:specify` of roadmap step 7 (owner editing)
- [ ] Review 2026-12-05 F7: the catalog and category pages jump from `h1` to the card's `h3` (`src/features/catalog/components/product-card.tsx:61`), which breaks heading order. Default now: kept; Lighthouse accessibility still meets its gate. — owner: developer, due: before the real launch (roadmap step 10)
- [ ] Review 2026-12-05 F8: `docs/design-system.md` inventory lacks the new listing components and the SiteHeader catalog link props. Default now: the code is the reference. — owner: developer, due: before the next UI feature's `sdd:screens`
- [ ] Review 2026-12-05 F9: the card and the product page keep two identical availability-to-badge maps (`product-card.tsx:20`, `product-page.tsx:15`), so a change to one can make a card disagree with its product page (AC-12). Default now: kept in step by hand. — owner: developer, due: before the next change to availability badges
- [ ] Review 2026-12-05 F10: `scripts/generate-listing-fixture.ts:62` deletes whatever folder it is given, so a wrong argument (`content`, `.`) wipes the catalog or the working tree. Default now: run only by CI into `$RUNNER_TEMP`. — owner: developer, due: before the generator is documented for local use
