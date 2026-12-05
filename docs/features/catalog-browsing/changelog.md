# Changelog — catalog-browsing

## catalog-browsing — the site can now be browsed: home showcase, full catalog and category pages

**What:** a visitor no longer lands on a "catalog coming soon" placeholder. There are three kinds
of listing, all built from one product card (main photo, name, price in hryvnias, availability
label; a sold-out card shows no price, and the whole card opens the product page):

- the **home page** introduces the workshop (handmade leather accessories, name embossing, free
  gift wrapping, buying through Instagram), shows a tile for every category that has a visible
  product, a selection of up to eight available products and a link to the whole catalog. When
  nothing is available, the selection disappears without leaving an empty block;
- the **catalog page** (`/uk/catalog/`, `/en/catalog/`) lists every visible product on one page,
  with a row of category links above the cards. The site header now links to it, so this is the
  address to put in the Instagram bio;
- each **category page** (`/uk/catalog/<category>/`) shows the category name, its description and
  its visible products. The category name on a product page now links there.

Every listing puts what can be bought or ordered first, newest date added first, then sold-out
items. Each listing has its own title, description and share photo, so a link sent in Direct
shows a proper preview: a category uses its own photo, or the main photo of its first product;
the catalog and home pages use the brand photo. Hidden products leave no trace in any listing,
tile, preview or count, and a category whose products are all hidden has no page, no tile and no
published photo. English pages show the Ukrainian name wherever an English one is missing.

**Not yet in this release:** an empty catalog cannot be published. If every product is hidden,
the build fails instead of showing the "new items are coming" note, so the previous version stays
live ([spec](spec.md) §8, review F1, due before the real launch). The note itself exists and is
tested at component level. Language alternates, the sitemap and rich search data for listings
come in roadmap step 6.

**Why:** the brand sells only through Instagram, and "what else do you have?" could only be
answered with the feed. A structured catalog that can be given as one link is half of the
problem the site exists to solve ([spec](spec.md) §1–§2). The key decisions:

- [ADR-0001](adr/0001-derive-listings-and-published-categories-in-the-content-layer.md): listing order and "which categories are published" are derived once, in the content layer, so every page shows the same order and the same visibility.
- [ADR-0002](adr/0002-serve-the-catalog-and-categories-under-a-catalog-segment.md): the catalog and its categories live under one `catalog` address segment.
- [ADR-0003](adr/0003-use-the-category-file-name-as-the-frozen-address-and-extend-the-git-address-guard.md): a category's address is its file name and freezes at its first publication; the git address guard now stops a publication that changes or reuses it, so a bio or Direct link never breaks. Renaming a category keeps its address.
- [ADR-0004](adr/0004-store-category-photos-in-their-own-folder-and-prune-unpublished-ones-after-the-build.md): category photos live in `public/images/categories/`, and the photos of unpublished categories are removed from the build output.
- [ADR-0005](adr/0005-check-listing-budgets-on-a-generated-200-product-build-in-ci.md): speed and weight budgets are checked in CI against a generated 200-product catalog.

**How to use:** link to `/uk/catalog/` from the Instagram bio and send `/uk/catalog/<category>/`
in Direct. In content, a product's optional `dateAdded` (`YYYY-MM-DD`, Kyiv calendar day) orders
listings and is never shown; the CMS fills it in on creation. A category may have a `photo` under
`/images/categories/` with its own optional photo description. New listing pages take their order
from `src/lib/content/listing.ts` and link through `ListingLink` (`src/components/listing-link.tsx`).

**Operational notes:**
- Migration: none (no database). The content schema gains two optional fields, `dateAdded` on products and `photo` on categories, shipped together with `public/admin/config.yml` and the demo content; existing content stays valid.
- New publication stops: a visible product dated after the day of publication (AC-06), a category photo outside `public/images/categories/`, and a changed or reused published category address (AC-10). Each reason names the product or category.
- Build: `npm run build` now prunes the photos of unpublished categories after image optimization. `CONTENT_DIR` points the content layer at another root; only the CI `listing-budgets` job sets it, on the fixture from `scripts/generate-listing-fixture.ts`.
- CI: Lighthouse now covers the home, catalog and one category page; a new `listing-budgets` job builds the 200-product fixture and checks the same budgets. Known gap: that job still passes if the fixture generator fails (review F5, [spec](spec.md) §8).
- Rollback: revert the merge commit and push; Cloudflare Pages rebuilds the previous site. A category published in this release keeps its address frozen in git history, so a later re-release cannot give that address to another category.

**Acceptance criteria delivered:** AC-01 to AC-14. The empty-catalog case of the catalog page is
deferred (review F1). Deferred coverage gaps, with behaviour already correct: AC-05 "date never
shown" is asserted on cards only (F2), AC-14 has no test for the Ukrainian name fallback on an
English card (F3). All deferred review findings are tracked in [spec](spec.md) §8.
