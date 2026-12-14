---
status: Draft
owner: "developer (idea author)"
reviewers: ["Tech Lead", "Security Lead"]
updated_at: "2026-12-04"
feature_size: "M"
---

# Spec — product-page

> **Glossary:** [CONTEXT](../../../CONTEXT.md)
> **Reference module / docs / channels used:** [`docs/idea-brief.md`](../../idea-brief.md) §2–§8, [`docs/roadmap.md`](../../roadmap.md) step 2 + D1, [`docs/architecture-map.md`](../../architecture-map.md) §Conventions / §Constraints, and the brand's public Instagram profile header (`instagram.com/pundyk_leathercraft`: categories, bio, highlight titles; posts were not readable without signing in).

## 1. Context

The workshop sells handmade leather goods only through Instagram (about 700 followers). Its
Threads and TikTok pages draw little traffic (owner-reported, idea brief §2). A **search visitor**
who doesn't know the brand has no page for any item that a search engine could show them. A
**social follower** has no single link to a product with its price and availability, only the feed.
The product page is where both of the brief's equal goals meet: search visitors arrive on it, and
it's the link followers share.

Why now: this is the first content-bearing step after the skeleton (roadmap step 2). The developer's
plan is to build a prototype on demo data and show it to the **business owner**, who hasn't seen the
site yet, before any real launch (idea brief §4, §7).

Committed approach: each product gets its own page with a complete set of details: photos, a price in
hryvnias, honest availability, materials, dimensions, colours,
and (until 2026-12-14) whether name embossing is offered. The page ends in a **Direct handoff**, a ready message that
names the exact item. It is grounded in three findings. First, competitive research found no
comparable Ukrainian leather shop that carries the chosen item into a messenger conversation; they
all end in a cart or a phone call, and the fullest detail sets (lead time, dimensions, per-item
status) were on an international marketplace listing. Second, the adversarial review's sharpest
vector is stale availability: the sale happens in Instagram, so the site is wrong until the owner
updates it. Third, success means a visitor reaches the owner's Direct with no "which one?" exchange
needed. Availability is shown as a plain state with no "last updated" date (owner decision).

Traceability:
- Assortment model: roadmap decision D1 resolved as a mix of ready items and made-to-order items. The three availability states are kept (owner decision, this spec). The business owner still has to confirm it (§8).
- Name embossing and free gift wrapping come from the brand's Instagram bio.
- The category names (wallets, card holders, shoppers, mini bags, glasses cases) come from the profile's highlights and post groups.
- Constraints carried from idea brief §5: no checkout, SEO mandatory, Ukrainian primary with English translation, the owner edits the catalog without the developer.
- Research sources (fetched on the day this spec was written): dagaz.in.ua, wili.com.ua, sandr.ua, dms-leather.odoo.com, en.pinkoi.com/product/rEhjn2ir, galenleather.com/pages/lead-time. The researcher could not verify how Instagram-only sellers word a handoff (RESEARCH_LIMITED).

## 2. Goals

- A visitor on a product page finds everything they need to decide (look, price, availability, size, material, how long it takes) without asking in Instagram first.
- The buy action takes the visitor into the brand's Instagram Direct with the exact item already identified, so the business owner never has to ask which item.
- Every published product is its own indexable page with a stable address, so search visitors can find it and followers' shared links keep working.

## 3. Non-goals

- On-site cart, payment, reservation or order records. The purchase happens in Instagram (idea brief §5).
- Choosing a colour or variant on the site. Colours are listed for information, and the details are settled in Direct, which keeps the page a description rather than a configurator.
- Catalog, category and home listings. That is roadmap step 3; this step links only to what already exists.
- A full English translation, the delivery-terms page and most search work. Those are roadmap steps 4, 5 and 6; this step follows the existing language and page conventions. From step 6 it takes only what every page must have by convention: the product page's own title, description and a stable address. It also takes the share preview card (photo, name, price) that a product link shows when it is shared in Instagram, because sharing is a core goal (§1). The sitemap, listings, language alternates and rich search-result data stay in step 6. The English product page already exists in this step with English interface text; where the owner left an English field empty, it shows the Ukrainian text (§5 Product rules).
- A "last updated" date on availability. The owner decided against it, so an old date doesn't put buyers off.
- The editing screens themselves. That is roadmap step 7; this step defines what a product consists of and what must hold before it can be published. Step 7 inherits one obligation from this spec: the catalog editor should refuse to save a visible product that breaks any publication rule in §5 Product rules and say why, so the owner sees the problem before publication.

## 4. User stories

The developer role from the glossary has no story here on purpose: the developer builds the page and does not use it. Their part in failure notices is an open question (§8).

### US-01: Decide from the page alone

**As a** search visitor
**I want** to see the product's photos, price, availability, materials, dimensions and colours on one page
**So that** I can decide whether I want it without first asking in Instagram

### US-02: Buy in Direct with the item named

**As a** visitor
**I want** the buy action to open a conversation with the brand that already names this product
**So that** I don't have to describe or screenshot the item I chose

### US-03: Open a shared link and trust the state

**As a** social follower
**I want** a product link shared in Instagram to open that product with its current availability
**So that** I know whether it's ready, made to order or gone before I write

### US-04: Ask about a sold-out item

**As a** visitor
**I want** a sold-out product's page to stay reachable, say it's sold out, and let me ask about a similar item
**So that** an old link or search result still leads to a conversation instead of a dead end

### US-05: Hide a product without deleting it

**As a** business owner
**I want** to mark a product hidden
**So that** I can prepare it in advance or take it off the site without losing its photos and text

### US-06: Describe made-to-order and personalisation

**As a** business owner
**I want** to mark items as made to order (the lead time and name embossing were dropped by the owner, 2026-12-14)
**So that** buyers know what to expect before they write

### US-07: Find the product in search

**As a** search visitor
**I want** each product to have its own page whose title and description name the item and the brand
**So that** a search result tells me what I'll find before I open it

### US-08: Know when a product can't be published

**As a** business owner
**I want** to be told, in plain words, when something about a product stops it from being published
**So that** a mistake doesn't silently keep the site out of date

## 5. Acceptance criteria

### Product rules (apply to every AC below)

- **Publication rules** (must hold for every product that is not hidden): a Ukrainian name, a Ukrainian description, a price that is a positive whole number of hryvnias, an availability, at least one photo, and a category that exists. Materials, dimensions, colours and all English fields are optional.
- **Hidden products are exempt:** a hidden product may be incomplete and never stops a publication. It must meet every publication rule at the moment it stops being hidden.
- **Publication:** every change the business owner saves is published automatically, with no further step by the owner. If any visible product breaks a publication rule, the whole publication stops and the live site stays on its last complete version. A product that was never published and breaks a rule simply stays off the site.
- **Empty optional details** are left out of the page: no empty row, no placeholder.
- **Dimensions** are a short free-text line written by the owner (for example «20 × 10 × 2 см»). **Colours** are a list of colour names, shown for information only.
- **Lead time:** none. The owner dropped it on 2026-12-14; the made-to-order label is enough and the terms are settled in Direct.
- **Photos:** the owner sets the order, and the first photo is the main one (used on the page first and in the share preview). When the owner leaves a photo description empty, the product name is used as its description.
- **Category:** the product page shows its category's name as plain text. It becomes a link once category pages exist (roadmap step 3).
- **Page address:** the owner sets it when creating the product and may correct it until the product is first published; from then on it never changes, it comes back unchanged if the product is hidden and shown again, and it is never given to another product.
- **Language:** the product page exists in Ukrainian and English. On the English page the interface is English, and any empty English field shows the Ukrainian text instead.
- **Ready Direct message:** written in the page's language and always names the product and links to its page. In stock: a request to buy. Made to order: an order request. Sold out: a question about a similar item. It never asks for initials: the owner dropped name embossing (2026-12-14).
- **Sold-out page:** keeps the photos, description, materials, dimensions and colours, and leaves out the price and gift-wrapping note.
- **Below the Direct handoff** (owner, 2026-12-14): the gift-wrapping note, then the delivery note.
- **Order and phone accordions** (owner, 2026-12-14): name, then availability and price, then the details («Матеріали / Кольори»), then the description on a linen panel. On phones the description and the details are two accordions (the description open, the details closed), «Опис» and «Характеристики», each with a chevron; on desktop both stay open.

### AC-01 (US-01) — happy path

**Given** a published product in stock with three photos, a price, materials, dimensions and two colours
**When** a search visitor opens its product page
**Then** the visitor sees the product name, all three photos, the price in hryvnias, the label «in stock», the description, materials, dimensions, the two colours, the free gift wrapping note and the Direct handoff

### AC-02 (US-02) — happy path

**Given** a visitor is on a published in-stock product's page
**When** the visitor chooses the Direct handoff
**Then** a Direct conversation with the brand opens, and a ready message containing the product name and the link to its page is available to send without retyping it

### AC-03 (US-08) — error

**Given** the catalog contains a visible product without a Ukrainian name or description, without an availability, or with a price that is not a positive whole number of hryvnias
**When** the catalog is published
**Then** the publication is stopped, the public product page keeps showing the last valid version, and the reason names the product and the field that is wrong, ready to be shown to the business owner (how it reaches the owner is §8)

### AC-04 (US-08) — domain invariant

**Given** the catalog contains a visible product with no photos
**When** the catalog is published
**Then** the publication is stopped, the live site stays on the previous complete version, and the reason says that the product needs at least one photo before it can appear on the site, ready to be shown to the business owner (how it reaches the owner is §8)

### AC-05 (US-05) — authorization

**Given** the business owner has marked a product hidden
**When** any visitor opens that product's address, including an old shared link
**Then** the visitor gets the site's "page not found" view with no trace of the product, and the product is not offered to search engines, because hiding it means withholding even the fact that it exists, while the owner keeps it intact in the catalog editor

### AC-06 (US-04) — happy path

**Given** a published product whose availability is sold out
**When** a visitor opens its product page
**Then** the page still shows the product's photos, description and details with the label «sold out» and without a price, the buy action is replaced by «ask about a similar item», and that action opens Direct with a ready message naming the sold-out product

### AC-07 (US-06) — happy path

**Given** a published made-to-order product
**When** a visitor opens its product page
**Then** the visitor sees «made to order» (no lead time), and the ready Direct message names the product as an order request; nothing on the page or in the message offers name embossing (dropped by the owner, 2026-12-14)

### AC-08 (US-06) — domain invariant (retired 2026-12-14: the owner dropped the lead time)

**Given** the catalog contains a visible product marked made to order without a lead time
**When** the catalog is published
**Then** the publication is stopped, the live site stays on the previous complete version, and the reason says that a made-to-order product must state how many days it takes, ready to be shown to the business owner (how it reaches the owner is §8)

### AC-09 (US-08) — cross-context

**Given** a visible product points to a category that no longer exists in the catalog
**When** the catalog is published
**Then** the publication is stopped, the live site stays on the previous complete version, and the reason names the product that points to a missing category, ready to be shown to the business owner (how it reaches the owner is §8)

### AC-10 (US-03) — happy path

**Given** a social follower has a shared link to a product that the business owner has just changed from in stock to sold out
**When** the follower opens the link 10 minutes or more after the owner saved that change, including from inside Instagram
**Then** the follower sees the product as sold out, not the old state

### AC-11 (US-07) — domain invariant

**Given** a published product
**When** the business owner changes its name or price and the change is published
**Then** the product keeps the same page address, so existing shared links and search results still open it, and the page's title and description name the product and the brand in the page's language

### AC-12 (US-02) — error

**Given** a visitor on a product page who is not signed in to Instagram or has no Instagram account
**When** the visitor chooses the Direct handoff
**Then** the page still shows the brand's Instagram profile name and lets the visitor copy the ready message in one action, so the visitor leaves with the product named and knows where to send it

### AC-13 (US-01) — happy path

**Given** a published in-stock product whose owner left materials, dimensions and colours empty
**When** a visitor opens its product page
**Then** the page shows no row, label or placeholder for those details, and everything else from AC-01 is shown as usual

### AC-14 (US-05) — domain invariant

**Given** the business owner keeps a hidden product with no price and no photos while preparing it
**When** any other change is published
**Then** the publication completes and the hidden product stays off the site; once the owner tries to make it visible while it still has no price or photos, the publication is stopped as in AC-03 and AC-04

## 6. Non-functional requirements

| Aspect | Target | Measurement |
|---|---|---|
| Page speed — Largest Contentful Paint, mobile | ≤ 2.9 s (was ≤ 2.5 s; raised by [visual-identity spec §6](../visual-identity/spec.md), 2026-12-05, for the self-hosted brand fonts) | Lighthouse mobile run on the built product page in CI; real-user field data once indexed |
| First-view page weight (HTML, styles, scripts, first photo) | ≤ 500 KB | Lighthouse transfer-size audit in CI |
| Publication latency (owner change → what a visitor sees) | ≤ 5 min median, ≤ 10 min worst, including copies kept by browsers and Instagram's in-app browser | Time from the owner's saved change to the live product page, opened fresh, showing it: publication pipeline records plus a check of the live page after each change |
| Accessibility | Lighthouse accessibility score ≥ 95; every photo has alt text in the page's language | Lighthouse in CI + content-schema check |
| On-page search basics (title, description, stable address, crawlable links, image alt text) | Lighthouse SEO score = 100 on the product page | Lighthouse in CI |
| Site availability | ≥ 99.9% monthly | External uptime check on one product page |

## 6.1 Security / privacy

- **Data classification:** public. Every product field is meant to be published, except hidden products, which stay internal for as long as they are hidden.
- **Personal data touched:** none. The visitor's conversation happens in Instagram, outside the site, and the page collects nothing.
- **AuthZ/AuthN impact:** one visibility rule, no sign-in. Visitors may see only products that are not hidden, and a hidden product is left out of the published site entirely (AC-05). Visitors cannot reach unpublished content because it never leaves the catalog. Only the business owner changes products, and that capability, with its sign-in, belongs to the catalog editor (roadmap step 7).
- **Abuse cases:**
  - Hidden-product leak: a hidden product must be absent from everything this step publishes, not just unlinked; the listings and the sitemap that later steps add must follow the same rule. The response is to hide its existence.
  - Markup injection through text fields: product names, descriptions and alt texts are shown as plain text. Nothing the owner types runs as page code.
  - Demo data indexed as the real brand: the prototype's invented products could appear in search under the brand name before the business owner agrees. The response is to keep the preview out of search until launch (§8).
  - Stale availability presented as fact: a sold item still shown in stock misleads buyers. The response is the publication-latency target (§6) and the sold-out flow (AC-06, AC-10). The owner's update habit is tracked as a KPI (§7).
- **Security review:** N/A. The only access rule is the hidden-product visibility rule. It is enforced by leaving hidden products out of the published output, which a content test can check, and no sign-in, personal data or visitor input is involved; the editor's sign-in is reviewed in roadmap step 7.

## 7. Metrics / KPIs

- **Direct conversations started from the site**: the number of DMs per month that contain a site product link from the ready message. Baseline: 0. Target: ≥ 10 per month within 90 days of the real launch. The business owner counts these in Instagram.
- **"Which item?" clarifications**: the share of site-originated DMs where the owner still has to ask which item is meant. Baseline: n/a (new). Target: ≤ 10% over the first 90 days after launch. Owner tally.
- **Indexed product pages**: the share of published products indexed by the main search engine. Baseline: 0. Target: ≥ 90% within 30 days of the real launch. Search-engine webmaster console.
- **Stale-availability incidents**: DMs about an item shown as available that was already sold. Baseline: TBD. The owner logs incidents for the first month after launch to set it. Target: ≤ 1 per month by the third month.

## 8. Open questions

- [ ] How does the reason for a stopped publication (AC-03, AC-04, AC-08, AC-09) reach the business owner, so US-08 holds? Default now: the developer receives the failure notice and the owner sees nothing. — owner: developer, due: before `sdd:design product-page`
- [ ] Can the Direct conversation open with the message already filled in, or does the visitor copy it in one tap and paste it? Default now: copy in one tap, then open Direct. — owner: developer, due: before `sdd:design product-page`
- [ ] Is showing Ukrainian text on English product pages acceptable for launch, or must English fields be filled before a product is shown in English? Default now: Ukrainian fallback (§5 Product rules). — owner: developer, due: before `sdd:specify` of roadmap step 5 (English version)
- [ ] Is name embossing free or extra, and should the page say so? Default now: the page says only «name embossing available», with no price. — owner: developer (asks the business owner), due: before the real launch (roadmap step 10)
- [ ] How is the demo preview kept out of search engines until the business owner agrees to launch? Default now: the preview tells search engines not to index it. — owner: developer, due: before roadmap step 8 (Live preview)
- [ ] Does the business owner confirm the mixed assortment, lead time in days and per-product name embossing? Default now: as specified here. — owner: developer (asks the business owner), due: before the real launch (roadmap step 10)
