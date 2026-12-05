# Epic — catalog-browsing

> **Spec:** [spec.md](../spec.md) · **Design:** [sad.md](../sad.md) · **Data model:** [data-model.md](../data-model.md) · **UX flows:** [ux-flows.md](../ux-flows.md) · **ADRs:** [adr/](../adr/) · **API:** none (static site, no contract change)

## Goal

Ship the three listings built from one product card: the home page, the catalog page and one page per category, each ordered with what can be bought first and newest first, with a permanent address and its own share preview (spec §2). A social follower reaches any visible product from the bio link in two taps, a search visitor learns what the workshop makes from the home page, and the business owner's changes reach every listing on the next publication with no extra step.

## Scope

- **In:** content schema (`dateAdded`, category photo) + CMS + demo content; content-layer listing functions; publication gate (future date, category photo path, category address guard); photo pruning and cache rules; product card, grid, category row/tiles, empty note; catalog, category and home routes; product → category link; listing share previews; e2e, Lighthouse budgets, the 200-product fixture job, freshness; docs.
- **Out (spec §3):** visitor filters, sorting, search or paging; a share button; showing date added, counts or "new" badges; sitemap, language alternates and structured data for listings (roadmap step 6); the editing screens (roadmap step 7).

## Task map

```mermaid
flowchart LR
    T1["T1 domain: content-schema-v3"]
    T2["T2 domain: listing-order-and-published-categories"]
    T3["T3 domain: publication-rules-date-and-category-photo"]
    T4["T4 app: listing-queries"]
    T5["T5 infra: category-address-guard"]
    T6["T6 infra: category-photo-pruning"]
    T7["T7 ui: product-card-and-grid"]
    T8["T8 app: listing-metadata"]
    T9["T9 ui: catalog-page-route"]
    T10["T10 ui: category-page-route"]
    T11["T11 ui: home-page"]
    T12["T12 ui: product-page-category-link"]
    T13["T13 tests: listing-fixture-generator"]
    T14["T14 tests: listings-e2e"]
    T15["T15 tests: visibility-and-preview-e2e"]
    T16["T16 wiring: ci-listing-budgets"]
    T17["T17 docs: docs-catalog-layout"]
    T1 --> T2
    T1 --> T3
    T2 --> T4
    T2 --> T5
    T2 --> T6
    T4 --> T8
    T4 --> T9
    T7 --> T9
    T8 --> T9
    T9 --> T10
    T9 --> T11
    T9 --> T12
    T4 --> T13
    T10 --> T14
    T11 --> T14
    T12 --> T14
    T6 --> T15
    T10 --> T15
    T11 --> T15
    T13 --> T16
    T14 --> T16
    T15 --> T16
    T16 --> T17
```

- **Wave 1:** T1, T7
- **Wave 2:** T2, T3
- **Wave 3:** T4, T5, T6
- **Wave 4:** T8, T13
- **Wave 5:** T9
- **Wave 6:** T10, T11, T12
- **Wave 7:** T14, T15
- **Wave 8:** T16
- **Wave 9:** T17

## Tasks

See [tracker.md](./tracker.md) for status. Machine contract: [tasks.json](../tasks.json).

| # | Task | Layer | Blocked by | DoD (short) |
|---|---|---|---|---|
| T1 | [Add dateAdded and the category photo to the content schema, CMS config and demo content](./content-schema-v3.md) | domain | — | drift test + new fixtures green; build passes on backfilled demo content; one commit |
| T2 | [Implement the pure listing order and published-category functions in the content layer](./listing-order-and-published-categories.md) | domain | T1 | unit tests pin every order and published-category rule |
| T3 | [Stop the publication on a future date added and on a category photo outside its folder](./publication-rules-date-and-category-photo.md) | domain | T1 | future date and wrong photo folder stop the gate with named reasons |
| T4 | [Expose localized listings, published categories with their photo, and the home selection](./listing-queries.md) | app | T2 | localized getters + photo/alt fallback tested in uk and en |
| T5 | [Extend the git address guard to freeze category addresses at first publication](./category-address-guard.md) | infra | T2 | scratch-repo tests for every category address case pass |
| T6 | [Prune unpublished category photos from the build output and cache category photos briefly](./category-photo-pruning.md) | infra | T2 | only published categories' photos remain in out/ |
| T7 | [Build the product card and the listing grid with first-row eager photos](./product-card-and-grid.md) | ui | — | card + grid render every availability state; lazy after row one |
| T8 | [Build the listing share-preview metadata and add the fixed brand photo](./listing-metadata.md) | app | T4 | metadata builder tested for home, catalog, category ± photo |
| T9 | [Add the catalog page route with the category row, empty-catalog note and header link](./catalog-page-route.md) | ui | T4, T7, T8 | /uk/catalog/ and /en/catalog/ built; header links to it |
| T10 | [Add the category page route generated only for published categories](./category-page-route.md) | ui | T9 | pages only for published categories; others 404 |
| T11 | [Rewrite the home page with the introduction, category tiles, selection and catalog link](./home-page.md) | ui | T9 | home: intro, tiles, ≤8 selection, catalog link; block left out when empty |
| T12 | [Turn the product page's category name into a link to its category page](./product-page-category-link.md) | ui | T9 | category name links to its page in the same locale |
| T13 | [Generate the 200-product listing fixture and read the content root from CONTENT_DIR](./listing-fixture-generator.md) | tests | T4 | 200-product fixture builds; order stable over it |
| T14 | [Cover the listing pages end to end on the built site](./listings-e2e.md) | tests | T10, T11, T12 | e2e covers catalog, home, category, product→category |
| T15 | [Prove on the build that hidden items leave no trace and previews use the right photo](./visibility-and-preview-e2e.md) | tests | T6, T10, T11 | no hidden trace in out/; preview photos as specified |
| T16 | [Add listing pages to Lighthouse, the 200-product budgets job and the freshness check](./ci-listing-budgets.md) | wiring | T13, T14, T15 | Lighthouse + 200-product budgets + freshness cover listings |
| T17 | [Record the catalog routes, category photos and fixture in CLAUDE.md and the architecture map](./docs-catalog-layout.md) | docs | T16 | CLAUDE.md + architecture map updated |

## Risks / Hard rules

- Only `src/lib/content/` reads `content/**`; listings and the published-category set come from its functions, and no public function returns a hidden product or a category without a visible product (CLAUDE.md, sad §8, ADR-0001).
- A schema change ships in ONE commit with `public/admin/config.yml` and the demo content (T1).
- No server runtime: every page is prebuilt; dynamic segments use `generateStaticParams` + `dynamicParams = false` (repo ADR-0001).
- Every user-facing string from `messages/{uk,en}.json` or localized content; `Link` from `@/i18n/navigation`.
- No counts, no date added on any page (spec §3, §6.1).
- Listing budgets: LCP ≤ 2.9 s, first view ≤ 500 KB, held at 200 visible products (spec §6) — the home first view is the main risk (sad §11).
- The editor's date widget format and default must be verified in T1 (sad §11).
