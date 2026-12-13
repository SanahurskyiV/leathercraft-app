---
status: current
mode: greenfield-bootstrap   # current (brownfield scan) | greenfield-bootstrap (target foundation)
updated_at: "2026-12-04"
reflects_commit: "a531777"
# machine-readable keys — the DECIDED toolchain for the skeleton; "" = not decided / not applicable.
language: "typescript (node 26 LTS)"
build_cmd: "npm run build"
test_cmd: "npm test"
lint_cmd: "npm run lint"
migration_tool: ""           # no database — content is versioned files in git (ADR-0002)
frontend: "next.js 16 (static export) + tailwind css 4 + shadcn/ui"
---

# Architecture map — pundyk-leathercraft-site

> The **target foundation** for a greenfield repo, fixed by `survey` with the developer on
> 2026-12-04, and read by specify / design / data-model / implement. Nothing below exists yet:
> `/sdd:scaffold` materializes it from `docs/features/_scaffold/tasks.json`, after which this map
> describes real code. Re-run `survey` once the repo drifts past `reflects_commit`.

Guiding constraint (developer decision): **the cheapest setup that has no obvious problems** —
$0/month running cost apart from the domain, commercial use allowed by every provider, and no
runtime services to operate. Product intent comes from `docs/idea-brief.md`: an SEO-first,
bilingual (Ukrainian primary, English translation) catalog of leather goods. Each product gets its
own indexable page with a "buy via Instagram" call to action. There is no checkout, and the
business owner edits the catalog without the developer.

## Stack

- Language / runtime: TypeScript (`strict: true`) on Node.js 26 LTS; package manager npm (`package.json`, `.nvmrc`). See ADR-0001.
- Frameworks: Next.js 16 App Router with `output: 'export'`, so the whole site is prebuilt static HTML (ADR-0001). React (the version Next 16 ships with). next-intl 4 for i18n (ADR-0004). zod for content-schema validation.
- Content management: Sveltia CMS. Its static admin SPA lives at `public/admin/` (`index.html` + `config.yml`) and commits content files to the GitHub repo. The owner signs in with GitHub through a small, free Cloudflare Worker OAuth relay (ADR-0002).
- UI: Tailwind CSS 4 and shadcn/ui primitives copied into `src/components/ui/`.
- Images: `next-image-export-optimizer` generates resized WebP variants at build time. `next/image` optimization cannot run in a static export. Before `next build` and `next dev`, `scripts/photo-meta.ts` (sharp) measures each product photo once, its displayed size (EXIF orientation applied) and its average colour, into `.cache/photo-meta.json` (git-ignored, never published). `src/lib/content/photo-meta.ts` adds them to each photo: the real size drives the product page's `sizes`, and the colour fills the photo's plate until it loads (`bg-photo-tint` in `globals.css`, the one place a content colour bypasses the tokens).
- Build / test / lint (feeds implement's command detection):
  - `npm run build`: `npm run photo-meta` (photo sizes and tints), `next build` (static export to `out/`), the image optimizer, then `scripts/prune-images.ts`.
  - `npm test`: `vitest run` (unit tests plus content-schema tests).
  - `npm run test:e2e`: Playwright against the built `out/` served locally.
  - `npm run lint`: `eslint .`. `npm run typecheck`: `tsc --noEmit`. `npm run format`: Prettier.
- Hosting (ADR-0003): Cloudflare Pages, free plan. It rebuilds automatically on every push to the default branch.

## C4 — system as it is

Target baseline (to be scaffolded). Nothing runs at request time except static file serving.

```mermaid
C4Container
    title Target containers - pundyk-leathercraft-site
    Person(visitor, "Visitor", "Buyer from search or a social-media follower")
    Person(owner, "Business owner", "Maintains products, photos, prices, availability")
    System_Ext(search, "Search engines", "Google and others crawl and index pages")
    System_Ext(instagram, "Instagram", "Where the purchase actually happens")
    System_Ext(github, "GitHub repository", "Source of truth for code and content files")
    Container(site, "Static site", "Next.js 16 static export on Cloudflare Pages", "UK and EN catalog pages, sitemap, robots, JSON-LD")
    Container(cms, "Admin UI", "Sveltia CMS static SPA at /admin", "Forms for editing products and categories in UK and EN")
    Container(auth, "OAuth relay", "Cloudflare Worker", "GitHub sign-in for the admin UI")
    Container(build, "Build pipeline", "Cloudflare Pages build", "Validates content and renders all pages on each push")
    Rel(visitor, site, "Browses catalog", "HTTPS")
    Rel(search, site, "Crawls", "HTTPS")
    Rel(site, instagram, "Buy button links to profile or DM", "HTTPS link")
    Rel(owner, cms, "Edits catalog", "Browser")
    Rel(cms, auth, "Signs in via")
    Rel(cms, github, "Commits content and images", "GitHub API")
    Rel(github, build, "Triggers on push")
    Rel(build, site, "Deploys static output")
```

## Module inventory

Target layout. Content-site style: route segments plus feature folders, not hexagonal layers.
There is no backend domain, because the "data layer" is typed, build-time reading of files.

| Module | Path | Layers | Wired at | Responsibility |
|---|---|---|---|---|
| routes | `src/app/[locale]/` | ui (route segments) | `src/app/[locale]/layout.tsx` | Pages per locale: home (`page.tsx`), catalog (`catalog/`), category (`catalog/[category]/`), product (`products/[slug]/`); `generateStaticParams` for every locale × slug |
| seo | `src/app/sitemap.ts`, `src/app/robots.ts`, `src/features/seo/` | ui + lib | `src/app/[locale]/layout.tsx` (metadata) | Metadata builders, hreflang alternates, canonical URLs, JSON-LD (`Product`, `Organization`, `BreadcrumbList`) |
| catalog | `src/features/catalog/` | content-access + ui | imported by route segments | Product and category listings, product card, product detail, Instagram CTA |
| content | `src/lib/content/` | content-access | imported by features | Reads `content/**` JSON, validates it with zod schemas, returns typed locale-resolved objects |
| i18n | `src/i18n/` + `messages/{uk,en}.json` | config | `src/i18n/routing.ts`, `src/i18n/request.ts` | Locale list (`uk` default, `en`), UI strings, locale-aware `Link` |
| ui | `src/components/ui/`, `src/components/` | ui primitives | — | shadcn/ui primitives and shared layout (header, footer, language switcher) |
| cms | `public/admin/` | config | `public/admin/config.yml` | Sveltia CMS collections that mirror the zod schemas (UK/EN fields) |
| content data | `content/products/`, `content/categories/`, `public/images/products/`, `public/images/categories/`, `public/images/brand/` | data | read at build | Demo data for the prototype, later the owner's real catalog. Category photos and the brand photo (share previews of the home and catalog pages) live beside the product photos |

## Conventions (cited — the rules a new feature must match)

Decided conventions. Citations point at the files `scaffold` will create.

- **Module wiring / registration:** pages are static route segments under `src/app/[locale]/`. Every dynamic segment exports `generateStaticParams` (locale × slug) and `dynamicParams = false`, and calls next-intl `setRequestLocale(locale)`. Features export server components from `src/features/<feature>/index.ts`. See `src/app/[locale]/layout.tsx`.
- **Error handling:** there is no runtime API, so errors are caught at build time. Invalid content makes `zod.parse` throw, which fails the build. Content must never ship half-broken. Missing slugs call `notFound()`, which renders `src/app/[locale]/not-found.tsx`. See `src/lib/content/schema.ts`.
- **IDs:** the public identity is the `slug`: lowercase latin, kebab-case, the same across locales, and also the file name (`content/products/<slug>.json`). There are no numeric IDs. See `src/lib/content/schema.ts`.
- **Persistence / content access:** only `src/lib/content/` reads `content/**`. Features and routes call its typed functions (`getProducts(locale)`, `getProductBySlug(slug, locale)`), never `fs` directly. Localized fields are stored as `{ uk, en }` objects. `uk` is required, and an `en` fallback to `uk` is applied in one place. See `src/lib/content/index.ts`.
- **Migrations:** none, because there is no database (ADR-0002). A content-schema change ships with an update to `public/admin/config.yml` and to the demo content in the same commit. The schema test fails if they drift. See `src/lib/content/schema.test.ts`.
- **Tests:** Vitest for unit and content-schema tests (`*.test.ts` next to the code). Playwright e2e in `e2e/` runs against the built `out/`: smoke (pages render, language switch), SEO checks (title/description, `hreflang`, canonical, JSON-LD present, sitemap lists every product). See `vitest.config.ts`, `e2e/smoke.spec.ts`.
- **Inter-module communication:** direct imports only (routes → features → `lib/content`). Features never import each other's internals, only their `index.ts`.
- **i18n:** every user-facing string comes from `messages/{uk,en}.json` or from localized content fields. Hard-coded copy in components is not allowed. URLs are always locale-prefixed (`/ua/...`, `/en/...`). The locale code stays `uk` (`lang`, `hreflang`); only its URL segment is `ua` (ADR-0004 amendment 2026-12-05). Routes read the locale with `routeLocale()` from `src/i18n/route-locale.ts`. See `src/i18n/routing.ts`.
- **SEO:** every page sets `generateMetadata` (title, description, canonical, `alternates.languages`, Open Graph). Product pages add JSON-LD `Product` with `offers.availability`. See `src/features/seo/metadata.ts`.
- **UI / styling:** Tailwind utility classes plus shadcn/ui primitives; design tokens live as CSS variables in `src/app/globals.css`. Details are in §Frontend / UI foundation below.
- **Code style / CI:** ESLint (`eslint-config-next`) and Prettier; TypeScript strict. GitHub Actions `ci.yml` runs lint → typecheck → test → build → e2e on each push and PR. See `.github/workflows/ci.yml`.

## Datastores

| Store | Engine | Accessed via | Notes |
|---|---|---|---|
| Content files | JSON files in git (`content/**`) | `src/lib/content/` at build time | Written by Sveltia CMS (owner) or by hand (developer). Validated by zod |
| Product images | Files in git (`public/images/products/`) | `next-image-export-optimizer` at build time | Uploaded through Sveltia CMS. Sized for a catalog of tens to hundreds of items, not thousands |
| Category photos | Files in git (`public/images/categories/`) | `next-image-export-optimizer` at build time | Optional, uploaded through Sveltia CMS on the category form. Only published categories' photos reach `out/` (`scripts/prune-images.ts`) |

## Frontend / UI foundation

- **Component library / design system:** shadcn/ui primitives copied into the repo. See `src/components/ui/`.
- **Design tokens:** CSS variables for color, radius and fonts in a Tailwind 4 `@theme` block. See `src/app/globals.css`. The visual identity is set later by `/sdd:design-system`.
- **Styling approach:** Tailwind CSS 4 utility classes. No CSS-in-JS and no CSS modules. See `src/app/globals.css`, `postcss.config.mjs`.
- **Shared primitives:** Button, Card, Badge (availability), Sheet (mobile nav); layout components Header, Footer, LanguageSwitcher. See `src/components/`.
- **State / data-fetching:** none on the client. Everything is server components rendered at build time. Client components only for small interactivity (language switcher, image gallery) and for loading media on demand (the home page films, the product photos after the main one and the related bags below them, ADR-0005).
- **Closest UI precedent:** the scaffolded home page `src/app/[locale]/page.tsx` is the first precedent. Feature screens copy its pattern.

## Where things live / closest precedents

- A new page type → `src/app/[locale]/<route>/page.tsx` with `generateStaticParams` and `generateMetadata`, modelled on the scaffolded home page (`src/app/[locale]/page.tsx`).
- A new content type → zod schema in `src/lib/content/schema.ts`, files under `content/<type>/`, a collection in `public/admin/config.yml`, and access functions in `src/lib/content/index.ts`.
- A new screen / UI component → composed from `src/components/ui/` and placed in `src/features/<feature>/components/`.
- A listing (home selection, catalog, category page) → order and visibility come from `src/lib/content/listing.ts` (`getListing`, `getHomeSelection`, `getPublishedCategories`); the views live in `src/features/catalog/components/` (`catalog-view.tsx`, `home-view.tsx`, `product-grid.tsx`), and listing links use `ListingLink` (`src/components/listing-link.tsx`, no prefetch).
- A large-catalog check → `scripts/generate-listing-fixture.ts` writes a 200-product content root; building with `CONTENT_DIR=<that root>` reads it instead of `content/`. Only the CI `listing-budgets` job sets `CONTENT_DIR`; normal builds never do.

## Constraints & known tech-debt

- **No server runtime.** Static export means no API routes, no middleware, no server actions, no ISR. Forms, a cart or payments would need a new ADR (e.g. Cloudflare Pages Functions). Checkout is out of scope per the idea brief.
- **The root `/` is redirected** to `/ua/` by Cloudflare Pages `public/_redirects` (old `/uk/*` addresses get a 301 to `/ua/*`), because middleware is unavailable in a static export.
- **Content changes go live only after a rebuild** (about 1–3 minutes). Cloudflare Pages free plan: 500 builds/month.
- **The owner needs a GitHub account** to use the admin UI. That is an onboarding step when the prototype is shown.
- **Images in git** keep the repo growing. That is acceptable for this catalog size. Revisit (e.g. Cloudflare R2) if the image folder passes about 1 GB.
- **Delivery terms** (idea brief §6, changed by the owner 2026-12-11): Nova Post, across Ukraine and abroad wherever Nova Post delivers. EN pages must state the delivery terms honestly; the full terms are on the editable delivery page (`content/pages/delivery.json`).
- **The hosting/domain budget is not yet decided** by the business owner. Cloudflare Pages is the free default, and switching to another static host is cheap (ADR-0003).

## Reconciliation with the authored architecture doc

No authored architecture doc exists. This map is the current reference. The product input is
`docs/idea-brief.md` (stack constraint "React + Next", SEO, UK/EN, owner-edited catalog, no
checkout), and every pick above stays within those constraints.
