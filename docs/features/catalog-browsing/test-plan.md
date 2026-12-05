---
status: Draft
owner: "developer (QA)"
reviewers: ["developer (implementer)", "developer (Tech Lead)"]
updated_at: "2026-12-05"
feature_size: "M"
---

# Test plan — catalog-browsing

The home page, the catalog page and one page per published category list only visible products, available ones first and newest date added first, each with a stable address and its own share preview. A future date added or a moved published category address stops the publication. A hidden product, or a category with no visible product, leaves no trace on the site.

> **Inputs:** [spec.md](./spec.md) §5, §6 · [sad.md](./sad.md) §6 F1–F8, §10 QG-1–QG-7 · [data-model.md](./data-model.md) §Indexes, §Test fixtures · [ux-flows.md](./ux-flows.md) · [tasks.json](./tasks.json). Levels confirmed with the developer on 2026-12-05.

## Levels

There is no database or server runtime. The real dependencies are the **content files**, the **git history** and the **built static site** (`out/`), so "integration" means running against real files, a real repository or the real build output, never a mocked file system or a mocked history.

| Level | Scope | Strategy (generic — no tool names) |
|---|---|---|
| Unit | Pure logic: the date and category-photo schema shapes, `orderListing`, `publishedCategories`, the localized getters and the photo / alt fallback chain, the home selection, the future-date rule with an injected "today", the listing metadata builder. | In-memory over JSON fixtures and inline arrays; no file writes, no network. |
| Integration | The publication gate, the category address guard and the photo pruning step against real dependencies they own: a throwaway content folder, a scratch git repository, a temp build-output folder; the 200-product fixture generator and a build from `CONTENT_DIR`. | Ephemeral real dependency: temp directory or scratch git repo created per test, deleted after. No mocked `fs` or `git`. |
| Contract | <!-- N/A: no API or event boundary — the site is static HTML; the CMS ↔ schema boundary is covered by the schema-drift unit test --> | — |
| E2E | The post-deploy freshness check, extended to the live catalog page (QG-5). | The existing freshness CI job polls the live catalog page with caching bypassed until it serves the pushed commit id. |
| Load | <!-- N/A: no throughput or concurrency NFR — see «NFR validation» below --> | — |
| Component | Product card per availability, product grid (eager first row, lazy rest), category row, category tiles, empty-catalog note, home page with and without the selection, the product page's category link. | Render server components to static markup with fixture data and stubbed translations; assert rendered text, links, attributes and absent elements. |
| Visual-regression | <!-- N/A: no visual-snapshot tooling in the repo; the developer chose not to add it for this feature (2026-12-05). Layout is guarded by the page-quality audit (layout shift) and component tests. --> | — |
| E2E-through-UI | Every listing and its links on the built static site (`out/` served locally), uk and en, following the ux-flows paths (US-01 … US-07). | The site is built from the demo content backfilled by T1 and served from a temp port; the browser opens real addresses and reads the head metadata. |

## AC coverage

| AC (spec.md §5) | Test name (intent-based) | Level | Expected outcome |
|---|---|---|---|
| AC-01 catalog order | `available products come before sold out, newest date first` | unit | in stock and made to order ordered together by date, newest first; the sold-out product after them |
| AC-01 | `product card shows photo, name, price and availability and opens the product` | component | in-stock and made-to-order cards show price in hryvnias; the sold-out card shows «sold out» and no price; the whole card links to the product page |
| AC-01 | `catalog page lists every visible product in listing order` (uk + en) | e2e-through-UI | `/<locale>/catalog/` shows the demo cards in the expected order; every visible product's address is linked; tapping a card opens its page |
| AC-02 home page | `home selection holds up to eight available products in listing order` | unit | with ten available products, the first eight of the catalog listing; sold-out never included |
| AC-02 | `only categories with a visible product get a tile, in owner order` | unit | three of five categories returned, by `order` then address |
| AC-02 | `home page shows intro, tiles, selection and catalog link` (uk + en) | e2e-through-UI | `/<locale>/` shows the introduction, a tile per published demo category in order, the selection and the link to the catalog; no tile for the empty or hidden-only categories |
| AC-03 category page | `category listing holds only that category's visible products in order` | unit | exactly its visible products, available first, sold out last; none from another category |
| AC-03 | `category page shows name, description and only its cards` (uk + en) | e2e-through-UI | `/<locale>/catalog/wallets/` shows the name, the description, the category row with wallets marked, and only the wallets cards |
| AC-04 share previews | `category preview uses its own photo, else the first listed product's main photo` | unit | wallets → its category photo with its alt chain; a category without photo → the main photo of its first listed product with that photo's alt |
| AC-04 | `listing metadata builds title with the brand, description and absolute preview image` | unit | title «<page name> — Pundyk Leathercraft»; category description or the fixed text; brand photo for home and catalog |
| AC-04 | `built listings carry the specified preview photo` | e2e-through-UI | `og:image` on wallets is its category photo, on card-holders its first product's main photo, on catalog and home the brand photo; all absolute and present in `out/` |
| AC-05 new product first | `newest dated available product is first in its listings` | unit | the product with today's date added is first among available products of its category, the catalog and the home selection |
| AC-05 | `date added is never shown` | e2e-through-UI | the newest demo product is the first card on its category page and the catalog; no listing or product page contains its date added |
| AC-06 future date (error) | `visible product dated after today in Kyiv is rejected` | unit | one reason naming the product and saying the date added cannot be in the future |
| AC-06 | `gate stops the publication on a future date added` | integration | gate run on a temp content folder with a future-dated visible product exits with failure; the job summary names the product and the reason |
| AC-07 undated product | `undated product goes after dated ones and before sold out` | unit | ordered after every dated available product, before the sold-out group |
| AC-07 | `undated demo product sits after the dated available cards` | e2e-through-UI | the undated demo product appears after the dated available cards and before the sold-out card; the build completed |
| AC-08 product → category | `product page renders its category name as a link` | component | the category name is a link to `/<locale>/catalog/<category>/` |
| AC-08 | `category link opens the category page in the same language` | e2e-through-UI | from a uk product page → the uk category page; from en → en |
| AC-09 hidden product and category (authorization) | `no public function returns a hidden product or an unpublished category` | unit | over the demo content and fixtures: no listing, selection, tile, row entry or preview photo holds the hidden product or the hidden-only category |
| AC-09 | `unpublished category photos are pruned from the build output` | integration | in a temp output folder, the hidden-only category's photo and all its variants are deleted; the published category's photo is kept |
| AC-09 | `built site holds no trace of hidden items` | integration | a scan of `out/` finds no hidden product address, name or photo file and no mini bags address, name or photo |
| AC-09 | `hidden-only category address shows page not found` (uk + en) | e2e-through-UI | `/<locale>/catalog/mini-bags/` shows the site's page-not-found view with no trace of the category; no listing renders a product count |
| AC-10 address frozen (invariant) | `published category address cannot change or be reused` | integration | on a scratch git repo: renaming a published category file stops the publication naming both addresses; a new category at a published address stops once it holds a visible product; the reason says a category's address never changes after first publication and is never given to another category |
| AC-11 rename keeps the link (invariant) | `renaming a published category's name passes the guard` | integration | on a scratch git repo: a title-only change passes; the category file name and therefore its page address are unchanged |
| AC-12 product turns sold out (cross-context) | `product changed to sold out leaves the selection and moves after available` | unit | after the change, it is absent from the home selection and placed after the available products of its category and the catalog |
| AC-12 | `sold-out card has no price` | component | the card reads «sold out» and shows no price, matching the product page |
| AC-13 all sold out | `home selection is empty when nothing is available` | unit | the selection is empty; tiles are still returned |
| AC-13 | `home page leaves out the selection block entirely` | component | no selection heading, grid or gap; intro, tiles and catalog link present |
| AC-14 English fallback | `empty English names fall back to Ukrainian and order is locale-independent` | unit | localized listings and categories show the Ukrainian name; the `uk` and `en` sequences are identical |
| AC-14 | `English listings show Ukrainian names with English interface` | e2e-through-UI | `/en/catalog/` and the card-holders tile show the Ukrainian category name; interface text English; card order equals `/uk/catalog/` |

## Edge cases / error paths

Dedicated rows above for each error / authorization / invariant AC: AC-06, AC-09, AC-10, AC-11. Further cases the spec, the data model and sad §6 imply:

- Visible product dated today in Kyiv while UTC is still yesterday (injected instant 22:30 UTC) → expected: passes; never counts as future.
- Hidden product with a far-future date added → expected: passes; its date is not checked.
- Date added saved blank by the editor → expected: read as absent; the product sorts as undated.
- Malformed or impossible date (`05.12.2026`, `2026-02-30`) → expected: the base shape check fails the gate, naming the product and field.
- Two products with the same date, or both undated → expected: ordered by address alphabetically, the same in both languages.
- Same content listed twice (demo and the 200-product fixture, uk and en) → expected: identical order every time (order stability, spec §6).
- Category photo uploaded outside the category folder → expected: the gate stops with a reason naming the category.
- Category photo without its own description → expected: the category name in the page's language is its alt; empty English → Ukrainian.
- Category photo emptied in the editor → expected: treated as no photo; the tile and preview use the first listed product's main photo.
- Category with no products, or only hidden ones → expected: no page, tile, row entry or preview; its photo absent from `out/`.
- Address of a not-yet-published category corrected → expected: the guard passes.
- New category reusing a published address while all its products are hidden → expected: the guard passes until one becomes visible.
- Category emptied and filled again → expected: same address, the guard passes.
- Shallow clone where the full history cannot be fetched → expected: the guard fails closed.
- No visible product at all → expected: the catalog page shows the "new items are coming" note and the Instagram link instead of an empty list.
- Card photos after the first row → expected: loaded lazily; the first row eager.
- Every card photo and tile on uk and en → expected: non-empty alt text in the page's language.
- Header on every page, including the bilingual 404 → expected: a link to the catalog page.
- Category description containing markup characters → expected: shown as plain text.

## Test data

- **Seed strategy:** JSON fixtures in `src/lib/content/__fixtures__/` matching the data-model entities ([data-model.md](./data-model.md) §Test fixtures): dated in stock / made to order / sold out, undated in stock, two same-date products, future-date visible (and its hidden twin), bad date, category with image, category image without alt, category image in the wrong folder, category with an emptied image. `orderListing` and `publishedCategories` are also tested over inline arrays. The e2e-through-UI suite uses the demo content backfilled by T1: `wallets` (own photo, description), `card-holders` (no photo, no English name), `shoppers` and `glasses-cases` (empty), `mini-bags` (photo, only a hidden product), dated and undated products, the hidden passport cover with a far-future date. No personal data anywhere.
- **Integration dependency:** a temp content folder copied from fixtures for the gate; a scratch git repository with scripted commits for the category address guard; a temp output folder with real photo files and optimizer-named variants for pruning; a temp content root from the 200-product generator for the `CONTENT_DIR` build. All real; nothing is mocked.
- **Cleanup boundary:** per test for temp folders and scratch repositories (system temp dir, removed in teardown). Per suite for the built site: built once, served from a temp port, stopped after the suite. Tests never write into the repo's own `content/` or `public/`.

## NFR validation (load)

<!-- N/A: no numeric NFR to load-test. The site is static files on a CDN; spec §6 has no throughput or concurrency target. -->

The numeric NFRs in spec §6 are page-quality budgets, a listing size, a latency bound and order stability. They are checked as follows:

- Largest Contentful Paint (mobile) ≤ 2.9 s → a mobile page-quality audit of the built `/uk/`, `/uk/catalog/` and `/uk/catalog/wallets/` on every CI run, failing above 2.9 s.
- First-view page weight ≤ 500 KB, photos below the first screen loaded on scroll → the same audit's transfer-size measure, failing above 500 KB; the component and e2e rows assert lazy loading after the first row.
- Listing size: 200 visible products on the catalog page → the parallel listing-budgets CI job builds the generated 200-product catalog and runs the same LCP and transfer-size checks on its catalog page and one category page.
- Accessibility score ≥ 95 and on-page search score = 100 on the home, catalog and category pages → the same audit, failing below either threshold; plus the alt-text edge case above.
- Publication latency ≤ 5 min median, ≤ 10 min worst → the freshness e2e row, extended to the live catalog page, records each commit-to-live delay.
- Order stability → the integration-level content test over the demo content and the 200-product fixture, uk and en (edge case above).

## CI placement

- **On every push and PR:** unit, component and integration (all fast and local), then build, the e2e-through-UI suite on the built site, and the page-quality audit of the three listing pages.
- **On every push and PR, in parallel:** the listing-budgets job (200-product fixture build + page-quality audit). It never runs in the Cloudflare build.
- **After a deploy to the default branch:** the freshness check on the live product and catalog pages (active once the live preview exists, roadmap step 8).
