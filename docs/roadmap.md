---
status: living
updated_at: "2026-12-05"
---

# Roadmap — pundyk-leathercraft-site

> **A decomposition, not a promise.** The overall idea broken into incremental steps: what each
> step is, where it comes from, how big it is — or that nobody has looked at it yet — and in which
> order, and parallel lanes, we walk them. **No dates** (except shipped history), **no scores** —
> order is the prioritization. The *solution* for any step lives in its `docs/features/<slug>/`
> spec, not here.

## Destination

Shoppers searching for leather goods and existing social-media followers both land on an
SEO-indexed, bilingual (UA/EN) catalog where every product has its own page that sends them to
Instagram to buy, and the business owner keeps that catalog current without the developer.

## Steps

| # | Step | Source | Size | Status |
|---|---|---|:---:|---|
| 1 | Scaffold the skeleton — static-export Next.js project with i18n routing, test harness, CI ([`_scaffold`](features/_scaffold/)) | `architecture-map.md` §Module inventory | S | shipped |
| 2 | Product page on demo data — a visitor opens a product and sees photos, price, availability and a "buy via Instagram" button; fixes the content schema ([`product-page`](features/product-page/)) | `idea-brief.md` §7. Recommendation | M | shipped |
| 3 | Catalog & categories browsing — home, full catalog, category pages, product cards; a link to share instead of the Instagram feed ([`catalog-browsing`](features/catalog-browsing/)) | `idea-brief.md` §2. Problem | M | shipped |
| 4 | Delivery & purchase terms page — how buying via Instagram works and where the business delivers | `idea-brief.md` §6. Risks | S | idea |
| 5 | English version — EN translation of every page type, language switcher, honest "no international shipping" wording. The UA / EN switcher in the header and the `/ua/` address of Ukrainian pages (ADR-0004 amendment) are in; a review of the EN copy is left | `idea-brief.md` §5. Out of scope | S | in progress |
| 6 | SEO layer — titles/descriptions, canonical, hreflang, sitemap, robots, JSON-LD `Product` / `Organization` / `BreadcrumbList` | `idea-brief.md` §5. Out of scope | S | idea |
| 7 | Owner edits the catalog at `/admin` — Sveltia CMS collections mirroring the schema (UA/EN fields) + GitHub OAuth relay | `idea-brief.md` §3. Users | M | idea |
| 8 | Live preview on Cloudflare Pages — a public URL to show the owner, rebuilt on every push | `idea-brief.md` §4. Why now | S | idea |
| 9 | Visual identity — design tokens and look-and-feel so the prototype convinces the owner ([`visual-identity`](features/visual-identity/)) | `architecture-map.md` §Frontend / UI foundation | S | shipped |
| 11 | Redesign «Warm sand» — the owner rejected the terracotta look; linen/sand/ink with the logo's oxblood, Playfair Display + Inter, Aveon-style home ([`warm-sand`](features/warm-sand/)) | owner feedback 2026-12-05 | S | in review |
| 10 | Real launch with the owner's catalog → see [Not yet specified](#not-yet-specified) | `idea-brief.md` §8. Open questions | fog | idea |

## Not yet specified

| Area | What we'd have to learn | Blocks | How it gets sharpened |
|---|---|:---:|---|
| Real launch | Whether the business owner accepts the site and will maintain the UA+EN catalog; their real assortment and photos; domain and budget; how the owner gets onboarded (GitHub account, editing skill) | 10 | Show the live prototype (steps 2–9) to the business owner and have the conversation |

## Out of scope

- Checkout on the site (cart, payment, orders) — purchase happens in Instagram (`idea-brief.md` §5).
- Languages beyond Ukrainian and English — not planned now (`idea-brief.md` §5).
- International shipping — the business doesn't ship abroad; the site only states it honestly (`idea-brief.md` §6).
- Any server runtime (API routes, forms, ISR) — the static export has none; would need a new ADR (`architecture-map.md` §Constraints).

## Open decisions

| # | Question | Type | Owner | Blocks |
|---|---|:---:|:---:|:---:|
| D2 | What are the actual delivery terms (regions, carriers, payment, lead time) the terms page states? | grilling | human | 4 |
| D3 | What does the EN version say to foreign visitors given there is no international shipping? | grilling | human | 5 |
| D4 | How technical is the business owner, and do they have (or will create) a GitHub account for `/admin`? | grilling | human | 7 |
| D5 | Domain and hosting budget for the real launch | grilling | human | 10 |

## Decisions so far

- Direction: SEO-first bilingual catalog with an Instagram buy CTA; prototype on demo data first, shown to the owner → [`idea-brief.md` §7](idea-brief.md)
- Next.js static export with TypeScript → [`ADR-0001`](adr/0001-use-nextjs-static-export-with-typescript.md)
- Catalog as git content, edited via Sveltia CMS → [`ADR-0002`](adr/0002-store-catalog-as-git-content-edited-via-sveltia-cms.md)
- Hosting on Cloudflare Pages free plan → [`ADR-0003`](adr/0003-host-on-cloudflare-pages-free-plan.md)
- Locale-prefixed URLs with next-intl (`uk` default, `en`) → [`ADR-0004`](adr/0004-use-locale-prefixed-urls-with-next-intl.md)
- D1 resolved: the assortment is a mix (in stock / made to order / sold out), still to be confirmed with the business owner → [`features/product-page/spec.md` §1](features/product-page/spec.md)
- Skeleton plan (5 tasks) → [`features/_scaffold/tasks.json`](features/_scaffold/tasks.json)
- Order: finish every page type (9 → 3 ∥ 4 → 5 ∥ 6) before the deploy (8), then owner editing (7); the owner sees the site locally meanwhile (2026-12-04) → [Execution path](#execution-path)

## Dependency graph

```mermaid
flowchart LR
  s1["1 · Scaffold"] -->|project skeleton to build into| s2["2 · Product page"]
  s1 -->|route layout + i18n exist| s4["4 · Delivery terms page"]
  s1 -->|buildable project to deploy| s8["8 · Live preview"]
  s1 -->|globals.css + ui primitives exist| s9["9 · Visual identity"]
  s2 -->|content schema + product card| s3["3 · Catalog browsing"]
  s2 -->|CMS collections mirror the content schema| s7["7 · Owner editing /admin"]
  s8 -->|OAuth relay needs a live site origin| s7
  s3 -->|every catalog page type exists to translate| s5["5 · English version"]
  s4 -->|terms page exists to translate| s5
  s3 -->|sitemap + metadata cover every page type| s6["6 · SEO layer"]
  s4 -->|sitemap + metadata cover the terms page| s6
  s5 -->|the owner must see the bilingual site| s10["10 · Real launch (fog)"]
  s6 -->|launch is pointless without indexability| s10
  s7 -->|the owner must be able to edit before launch| s10
  s9 -->|the prototype shown must look finished| s10
```

## Execution path

Zones follow `architecture-map.md` §Module inventory. The skeleton now exists, so zone folders
marked `(new)` are created by their step; the rest are real paths. Re-cut if the layout drifts.

| Wave | Steps | Zone per step (why parallel-safe) | Unlocks |
|:---:|---|---|---|
| 1 | 1 | whole repo skeleton — done | 2, 4, 8, 9 |
| 2 | 2 | product page — shipped 2026-12-04 | 3, 7 |
| 3 | 9 | `src/app/globals.css`, `src/components/ui/`, shared layout in `src/components/` — first, so every later page is built in the final look rather than restyled | 3, 4 (look) |
| 4 | 3 ∥ 4 | 3: `src/features/catalog/`, `src/app/[locale]/catalog/` (new) · 4: `src/app/[locale]/delivery/` (new) — disjoint; both append keys to `messages/uk.json` and a header nav link (append-only, merge-trivial) | 5, 6 |
| 5 | 5 ∥ 6 | 5: `messages/en.json`, `en` content fields, `src/components/` language switcher · 6: `src/features/seo/`, `src/app/sitemap.ts` (new), `src/app/robots.ts` (new) — disjoint | 8 |
| 6 | 8 | Cloudflare Pages project settings (new), `public/_redirects` — deploy once every page type exists | 7 |
| 7 | 7 | `public/admin/`, OAuth relay worker (new) — needs the live origin from 8 | 10 (after recon) |

Order decision (2026-12-04): the business owner lives with the developer and sees the site
locally at any time, so the live preview (8) no longer has to come early. Every page type is
finished first and deployed once; owner editing (7) follows the deploy because its OAuth relay
needs a live origin.

## Shipped

| Step | Shipped | Link |
|---|---|---|
| Scaffold the skeleton | 2026-12-04 | commit `62a8d7e` (`scaffold: materialize skeleton`) |
| Product page on demo data | 2026-12-04 | [changelog](features/product-page/changelog.md) · [PR #1](https://github.com/SanahurskyiV/leathercraft-app/pull/1) |
| Visual identity (the wordmark waits for the owner's SVG, task T12, before step 8) | 2026-12-05 | [changelog](features/visual-identity/changelog.md) · [PR #2](https://github.com/SanahurskyiV/leathercraft-app/pull/2) |
| Catalog & categories browsing (an empty catalog cannot be published yet, review F1, before the real launch) | 2026-12-05 | [changelog](features/catalog-browsing/changelog.md) · [PR #3](https://github.com/SanahurskyiV/leathercraft-app/pull/3) |
