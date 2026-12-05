---
status: approved
feature_size: "M"
updated_at: "2026-12-05"
---

# UX flows — catalog-browsing

> User flows for every UI-touching §4 user story, produced by `ux-flows` (after `clarify`, before
> `design`) and read by `design` (evidence for the target-surface + UI-architecture decisions),
> `sequences` (UI-driven flows align on SCR ids), `screens` (details every inventory row) and
> `plan-tests` (the e2e-through-UI paths). **Always markdown + mermaid `flowchart`**, whatever the
> design tool — this artifact is flow-altitude, not visual design.

## Platform decisions

- **Posture:** responsive-both, per `docs/design-system.md` (confirmed this stage). Phone (375 px) and desktop (from 768 px) are equal targets: followers arrive from the Instagram bio on phones, search visitors on both. Every path below exists at both widths.
- **Three listings, one product card:** the home page, the catalog page and the category pages are full pages. There are no dialogs, steps, paging, "load more", filters or sorting between arriving and a product page. A visible product is at most two taps from the bio link: the catalog link, then its card.
- **Category navigation has exactly four entry points:** the site header's link to the catalog, the home page's category tiles, the row of category links on the catalog and category pages, and the category name on the product page. There is no other category menu.
- **Sharing happens outside the site:** there is no share button. A listing is shared by its permanent address, and Instagram or the browser shows the listing's own preview.
- **Language:** the same flows run on the Ukrainian and English pages. The language switch is not part of these flows (roadmap step 5).
- **External screens** (the brand's Instagram profile, a link preview in a chat, a search result) are flow entry and exit points only. Their behaviour isn't ours to specify.
- **A stopped publication has no visitor screen:** the live site stays on its last complete version. How the reason reaches the business owner is the product-page spec's open question, and the owner-facing screens belong to the catalog editor (roadmap step 7).

## Screen inventory

| ID | Screen | Purpose | Entry | Exit |
|---|---|---|---|---|
| SCR-01 | Home page | Introduces the workshop and how buying works, shows a tile for every category with a visible product and up to eight available products, and links to the whole catalog | Search result (SCR-08), shared link (SCR-07), the site root, the way on from SCR-05 | SCR-02, SCR-03, SCR-04 |
| SCR-02 | Catalog page | Lists every visible product, available first, then sold out; a short "new items are coming" note when nothing is visible | The bio link (SCR-06), the site header, SCR-01, shared link (SCR-07), SCR-08 | SCR-03, SCR-04, SCR-06 (from the empty-catalog note) |
| SCR-03 | Category page | Lists the visible products of one category with its name and description, and the category row with this category marked | SCR-01 tile, the category row on SCR-02 or SCR-03, the category link on SCR-04, shared link (SCR-06, SCR-07), SCR-08 | SCR-04, another SCR-03, SCR-02 |
| SCR-04 | Product page | One product in its current availability, now with its category name as a link (built in `product-page`, its SCR-01) | Any card on SCR-01, SCR-02 or SCR-03 | SCR-03 (category link), Instagram Direct (product-page flows) |
| SCR-05 | Page not found | The site's page-not-found view, shown for the address of a category with no visible product, with no trace of it (built in `product-page`, its SCR-02) | A category address with only hidden products, or one never published | SCR-01 |
| SCR-06 | Brand's Instagram profile (external) | Where the bio holds the catalog link and posts or stories carry category links | Instagram | SCR-02, SCR-03 |
| SCR-07 | Link preview in a chat (external) | The preview card Instagram Direct or a messenger shows for a shared listing link: page name with the brand, description, photo | A follower sends a listing's address | SCR-01, SCR-02, SCR-03 |
| SCR-08 | Search result (external) | Where a search visitor meets a listing page's title and description | A search engine query | SCR-01, SCR-02, SCR-03 |

## Flows

### Flow: US-01 — Browse the whole catalog from the bio

```mermaid
flowchart TD
    A[SCR-06 Brand Instagram bio] -->|taps the catalog link| C[SCR-02 Catalog page]
    B[Site header on any page] -->|chooses the catalog| C
    C --> D{Any visible product?}
    D -->|no| E[SCR-02 note that new items are coming, link to the brand Instagram]
    E -->|follows the link| A
    D -->|yes| F[SCR-02 category row, then every visible card: available newest first, then sold out]
    F --> G{English page with an empty English name?}
    G -->|yes| H[English interface, Ukrainian name shown, same order as the Ukrainian page]
    G -->|no| I[Names in the page's language]
    H --> J{Card availability}
    I --> J
    J -->|in stock or made to order| K[Card: main photo, name, label, price in hryvnias]
    J -->|sold out| L[Card: main photo, name, sold-out label, no price]
    K -->|taps the card| M[SCR-04 Product page]
    L -->|taps the card| M
    F -->|chooses a category in the row| N[SCR-03 Category page, see Flow US-03]
```

A social follower taps the catalog link in the brand's Instagram bio, or any visitor chooses the catalog in the site header, and lands on the catalog page. If no product is visible at all, the page shows a short note that new items are coming and a link back to the brand's Instagram instead of an empty list. Otherwise it shows the row of category links and then every visible product on one page: the available ones (in stock and made to order together) first, newest date added first, then the sold-out ones. On an English page the interface is English; a product whose English name is empty shows its Ukrainian name, and the order is the same as on the Ukrainian page. An available card shows the main photo, the name, the availability label and the price in hryvnias; a sold-out card shows the same without a price. Tapping any card opens its product page, so any visible product is two taps from the bio. Choosing a category in the row leads to that category's page (Flow US-03).

### Flow: US-02 — Understand the brand from the home page

```mermaid
flowchart TD
    A[SCR-08 Search result] -->|opens the site| B[SCR-01 Home page]
    B --> C[SCR-01 introduction: handmade leather accessories, name embossing, free gift wrapping, buying through Instagram]
    C --> D[SCR-01 a tile for every category with a visible product, in the owner's category order]
    D --> E{Any available product?}
    E -->|yes| F[SCR-01 selection of up to eight available products, in listing order]
    E -->|no, every visible product is sold out| G[SCR-01 selection left out, no heading or gap where it would be]
    F --> H[SCR-01 link to the whole catalog]
    G --> H
    H --> I{Visitor goes on}
    I -->|taps a category tile| J[SCR-03 Category page, see Flow US-03]
    I -->|taps a product in the selection| K[SCR-04 Product page]
    I -->|chooses the whole catalog| L[SCR-02 Catalog page, see Flow US-01]
```

A search visitor opens the site from a search result and lands on the home page. It first introduces the workshop: handmade accessories of natural leather, name embossing, free gift wrapping, and that buying happens through Instagram. Below come the category tiles, one for every category that has at least one visible product, in the owner's category order; a category with no visible product has no tile. Then, if any product is available, a selection of up to eight available products in listing order (newest first). If every visible product is sold out, the selection is simply absent, with no heading or empty space left behind. Last comes the link to the whole catalog. From here the visitor taps a tile (Flow US-03), a product in the selection (its product page), or the whole catalog (Flow US-01).

### Flow: US-03 — Browse one category

```mermaid
flowchart TD
    A[SCR-01 category tile] -->|taps it| E{Does the category hold a visible product?}
    B[SCR-02 or SCR-03 category row] -->|chooses a category| E
    C[SCR-04 category name, see Flow US-06] -->|chooses it| E
    D[SCR-06, SCR-07 or SCR-08 category link] -->|opens it| E
    E -->|yes| F[SCR-03 Category page: name, category row with this category marked]
    E -->|no| G[SCR-05 Page not found, see Flow US-07]
    F --> H{Did the owner write a description?}
    H -->|yes| I[SCR-03 description shown under the name]
    H -->|no| J[SCR-03 no description, no empty space]
    I --> K[SCR-03 only this category's visible cards: available newest first, then sold out]
    J --> K
    K -->|taps a card| L[SCR-04 Product page]
    K -->|chooses another category in the row| F
```

A visitor reaches a category page four ways: a tile on the home page, the category row on the catalog or another category page, the category name on a product page, or a category link from Instagram, a chat or a search result. Tiles and rows only ever show categories with a visible product, so the only way to reach an empty category is its address directly; that leads to the page-not-found view (Flow US-07). Otherwise the category page shows the category's name, its description when the owner wrote one (and nothing in its place when not), the category row with the current category marked, and only this category's visible products in listing order: available first, newest first, then sold out. Tapping a card opens its product page; choosing another category in the row opens that category's page the same way.

### Flow: US-04 — Share a listing with a preview

```mermaid
flowchart TD
    A[SCR-01, SCR-02 or SCR-03 listing page] -->|follower copies its address in the browser or Instagram| B[Sends the link in Instagram Direct or a messenger]
    B --> C[SCR-07 Link preview: page name with the brand, description, photo]
    C --> D{Which listing?}
    D -->|home or catalog| E[Fixed brand photo, fixed interface description]
    D -->|category with its own photo| F[Category photo, category description or a fixed one]
    D -->|category without its own photo| G[Main photo of the first product in its listing]
    E --> H[Recipient taps the preview]
    F --> H
    G --> H
    H --> I[Opens the same listing at its permanent address: SCR-01, SCR-02 or SCR-03]
```

A social follower on a listing page copies its address, using the browser or Instagram's own share, since the site has no share button, and sends it in Instagram Direct or a messenger. The chat shows a preview with the page name and the brand (for example «Гаманці — Pundyk Leathercraft»), a description and a photo. The photo depends on the listing: the home and catalog pages always use the fixed brand photo; a category with its own photo uses it; a category without one uses the main photo of the first product in its listing. A category's description is its own, or a fixed interface text when the owner wrote none; home and catalog use fixed texts. The recipient taps the preview and opens the same listing at its permanent address. The owner putting the catalog link in the bio is the same path with SCR-06 as the place it's shared.

### Flow: US-05 — New products come first (visitor side)

```mermaid
flowchart TD
    A[Owner adds or changes a product, the editor fills in today as its date added] --> B[The change is published]
    B --> C[SCR-06 Follower opens the catalog link from the bio]
    C --> D[SCR-02 Catalog page]
    D --> E{Where does the product sit in the listing?}
    E -->|available, newest date added| F[First among the available cards]
    E -->|available, no date added| G[After the dated available cards, before the sold-out ones]
    E -->|sold out| H[After every available card, sold-out label, no price]
    F --> I[Same place on its SCR-03 Category page and in the SCR-01 selection, in both languages]
    G --> I
    H --> J[Same place on its SCR-03 Category page, left out of the SCR-01 selection]
    I --> K[No page shows the date added]
    J --> K
```

The owner adds a product, and the catalog editor fills in today as its date added; or the owner changes an existing product, for example marks it sold out. Once the change is published, a follower who opens the catalog link from the bio finds the product where the listing rules put it. A new available product is first among the available cards. An available product with no date added comes after the dated available ones and before the sold-out ones. A product that has just sold out moves after every available card, shows «sold out» and no price, matching its product page. The same place holds on its category page and, for available products, in the home page's selection; a sold-out product leaves the selection. The order is the same in Ukrainian and English, and no page ever shows the date added.

### Flow: US-06 — Go from a product to its category

```mermaid
flowchart TD
    A[SCR-04 Product page] -->|chooses the category name| B{Product page language}
    B -->|Ukrainian| C[SCR-03 Ukrainian category page]
    B -->|English| D[SCR-03 English category page]
    C -->|taps another card| A
    D -->|taps another card| A
    C -->|chooses another category in the row| E[SCR-03 Another category page, see Flow US-03]
    D -->|chooses another category in the row| E
```

On a product page the category name is now a link. Choosing it opens that category's page in the same language as the product page: the Ukrainian product page leads to the Ukrainian category page, the English one to the English. From there the visitor can open another product of the same category, which brings them back to a product page, or move on to another category through the category row (Flow US-03). A visible product always sits in a category that has a visible product, so this link never leads to a missing page.

### Flow: US-07 — Prepare products and categories in advance (visitor side)

```mermaid
flowchart TD
    A[Owner keeps a product hidden, or a whole category whose products are all hidden] --> B[Visitor browses SCR-01, SCR-02, SCR-03 or shares their links to SCR-07]
    B --> C[No card, tile, row entry, preview photo or count reveals the hidden product or the empty category]
    D[Visitor opens a category address directly] --> E{Does the category hold a visible product?}
    E -->|yes| F[SCR-03 Category page with its visible products only]
    E -->|no: only hidden products, or never published| G[SCR-05 Page not found, no trace of the category]
    G -->|chooses the way on| H[SCR-01 Home page]
```

The owner prepares products, or a whole new category, hidden. A visitor browsing the home, catalog and category pages, or sharing their links, sees nothing of them: no card, no tile, no entry in the category row, no preview photo and no count that would hint something exists. A category whose products are all hidden has no tile and no row entry anywhere. If someone opens its address directly, they get the site's page-not-found view with no name, photo or hint of the category, the same as for an address that was never published, and a way on to the home page. A category that does hold a visible product opens normally and lists only its visible products. The owner's side, marking products hidden in the catalog editor, is drawn in roadmap step 7.

### Flow: US-08 — Keep shared category links working (visitor side)

```mermaid
flowchart TD
    A[SCR-06 bio or story, SCR-07 chat or SCR-08 search result with a category link] -->|follower opens it| B{What happened to the category since the link was shared?}
    B -->|nothing| C[SCR-03 Category page]
    B -->|renamed| D[SCR-03 Category page at the same address, showing the new name]
    B -->|emptied: no visible product left| E[SCR-05 Page not found, no trace of the category]
    E --> F[The address stays reserved: the same link opens SCR-03 again once a visible product returns]
```

A follower opens a category link from the bio, a story, a chat or a search result. If nothing has changed, the category page opens. If the owner renamed the category, the same link still opens the same page, which now shows the new name: a category's address never changes after its first publication. If the owner has since hidden or sold off every visible product so none is left, the address shows the page-not-found view like any empty category (Flow US-07), but it stays reserved for that category, so the same link works again as soon as a visible product returns. An address change after publication never reaches visitors at all: the publication is stopped instead (see the out-of-scope note below).

### Out of scope — no UI in this step

Every §4 user story has a visitor-side flow above. Two error outcomes have no screen in this step:

- **US-05, a date added in the future (AC-06)** and **US-08, a changed or reused category address (AC-10).** The publication is stopped and the live site stays on its last complete version, so a visitor sees nothing change. How the reason reaches the business owner is the product-page spec's open question, and the owner-facing screens belong to the catalog editor (roadmap step 7).

## AC coverage

| AC | Shown by | Notes |
|---|---|---|
| AC-01 | Flow US-01 → «any visible product? yes» → «in stock or made to order» and «sold out» card branches → SCR-04 | Order: available newest first, then sold out |
| AC-02 | Flow US-02 → tiles only for categories with a visible product → «any available product? yes» → selection of up to eight → link to the whole catalog | |
| AC-03 | Flow US-03 → «visible product? yes» → «description written? yes» → only this category's cards, sold out last | |
| AC-04 | Flow US-04 → SCR-07 → «home or catalog», «category with its own photo», «category without its own photo» branches | How the preview is produced is a `design` decision |
| AC-05 | Flow US-05 → «available, newest date added» → first among the available cards, same place on SCR-03 and in the SCR-01 selection → no date shown | |
| AC-06 | N/A: no UI in this step | A stopped publication has no visitor screen; the live site stays as it was. Owner-facing reason: product-page spec's open question, catalog editor (roadmap step 7) |
| AC-07 | Flow US-05 → «available, no date added» → after the dated available cards, before the sold-out ones | |
| AC-08 | Flow US-06 → «product page language» → Ukrainian / English SCR-03 | |
| AC-09 | Flow US-07 → nothing reveals the hidden product or empty category → «visible product? no» → SCR-05 with no trace; Flow US-03 → «no» → SCR-05 | Keeping the empty category's photos out of the published site is a build rule with no screen; `design` owns it |
| AC-10 | N/A: no UI in this step | Same as AC-06; visitors never see a changed address because the publication stops |
| AC-11 | Flow US-08 → «renamed» → SCR-03 at the same address with the new name | Flow US-08 «emptied» branch shows the address staying reserved |
| AC-12 | Flow US-05 → «sold out» → after every available card, no price → left out of the SCR-01 selection; Flow US-01 → sold-out card branch | |
| AC-13 | Flow US-02 → «any available product? no» → selection left out, no heading or gap | |
| AC-14 | Flow US-01 → «English page with an empty English name? yes» → Ukrainian name, same order | Applies equally to category tiles and rows (Flow US-02, US-03) |
