# Changelog — product-page

## 2026-12-05 — LCP budget amended by visual-identity

**What:** the product page's mobile LCP budget (spec §6, test plan, SAD QG) is now ≤ 2.9 s
instead of ≤ 2.5 s; `lighthouserc.json` asserts 2900 ms on `/uk/products/demo-bifold-wallet/`.

**Why:** the self-hosted brand fonts of [visual-identity](../visual-identity/spec.md) (§6, review
2026-12-05 F2) add ≈ 0.4 s of simulated slow-4G LCP, and dropping their preloads does not help.
Returning to 2.5 s by trimming the page's scripts is an open question in visual-identity spec §8.
At visual-identity re-review 2026-12-05 (N1) the rarely used Latin-1 glyphs moved into on-demand
font files; the page now measures 2594–2626 ms locally, and the 2.9 s budget stays as headroom.

## product-page — every product has its own bilingual page that hands the buyer to Instagram Direct

**What:** each visible product in the catalog now has a static page in Ukrainian and English at
`/<locale>/products/<slug>/`. The page shows the photos, the price in hryvnias, the availability
(in stock, made to order or sold out), the description, and materials, dimensions and colours
when the owner filled them in. Made-to-order products also show the lead time and the name
embossing note. Every page ends with a Direct handoff: a ready message in the page's language
that names the product and links to its page, a one-tap copy button, and a "Write in Direct"
link (`ig.me` on phones, the brand profile on desktop). The brand's Instagram name stays visible
for visitors without an Instagram account. A sold-out page keeps the photos and details, drops
the price, and asks about a similar item instead. A hidden product has no page, no photo and no
mention anywhere in the built site. Before every build a publication gate checks the catalog. If
a visible product breaks a rule, or a published address was changed or reused, the build stops
with a plain-Ukrainian reason that names the product and the field.

**Why:** a search visitor had no page a search engine could show for any item, and a follower had
no single link with a price and availability, only the feed ([spec](spec.md) §1–§2). The key
decisions:

- [ADR-0001](adr/0001-gate-publication-on-content-validation-and-email-the-owner-via-the-ci-check.md): the publication gate runs in CI and in the Cloudflare build. A stopped publication keeps the last good site live, and the owner hears about it through the failed GitHub check.
- [ADR-0002](adr/0002-filter-hidden-products-in-the-content-layer-and-validate-only-visible-ones-strictly.md): hidden products are filtered out in the content layer and may stay incomplete while the owner prepares them.
- [ADR-0003](adr/0003-use-the-product-file-name-as-the-permanent-page-address-and-guard-reuse-in-the-publication-gate.md): the file name is the permanent address. Git history guards it against renames and reuse once a version has gone live.
- [ADR-0004](adr/0004-copy-the-ready-message-and-open-the-ig-me-direct-link-with-a-visible-fallback.md): copy the ready message, then open Direct, with a visible fallback.
- [ADR-0005](adr/0005-serve-product-pages-under-a-shared-products-segment-after-the-locale.md): product pages live under `/<locale>/products/`.

**How to use:** add or edit `content/products/<slug>.json` (or edit it at `/admin` once roadmap
step 7 ships) and push. The site rebuilds with no further step. To withhold a product, set
`hidden: true`: its address then returns the site's "page not found" view. Run `npm run validate`
to see the gate's reasons locally. For example, a visible product with no photos yields
«demo-bifold-wallet — фото — Потрібне щонайменше одне фото, перш ніж товар з'явиться на сайті.»

**Operational notes:**
- Migration: none (content is JSON in git). The content schema moved to v2 (the `hidden` flag, product details, `content/site.json` site settings). `public/admin/config.yml` and the demo content changed in the same commit.
- Feature flag / config:
  - CI now checks out the full git history (`fetch-depth: 0`), because the address guard reads every published address from git. In the Cloudflare Pages build the guard runs `git fetch --unshallow` itself. If it still can't read the history, it fails closed and every publication stops, so check this on the first real deploy (roadmap step 8).
  - The `freshness` job (AC-10 commit-to-live latency) runs only on pushes to `main` when the repository variable `FRESHNESS_CHECK=on` is set. Leave it off until the live preview exists (roadmap step 8).
  - `public/_headers`: HTML revalidates on every request. `/_next/static/*` is cached for a year as immutable. Product photos get `max-age=600` with `stale-while-revalidate`.
  - Lighthouse budgets (mobile LCP ≤ 2.5 s, weight ≤ 500 KB, accessibility ≥ 95, SEO = 100) run in CI on the built product page.
- Rollback: revert the merge commit and push. Cloudflare Pages redeploys the previous static site, and no data needs to be restored.

**Acceptance criteria delivered:** AC-01…AC-14. In-stock, made-to-order and sold-out pages; the
Direct handoff with a ready message and a copy fallback; the publication gate's reasons for a
missing name, description, price, availability, photo, lead time or category; hidden products
withheld entirely; permanent addresses; empty details left out; and HTML that revalidates so a
change to sold out is seen on the next visit. AC-10's end-to-end latency on the live site is
measured by the `freshness` job once the preview exists. Still open in [spec](spec.md) §8:
showing Ukrainian text on English pages, the embossing price, keeping the preview out of search
engines, and the owner's confirmation of the assortment.
