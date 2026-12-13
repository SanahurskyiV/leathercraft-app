# pundyk-leathercraft-site

An SEO-first, bilingual (Ukrainian primary, English translation) catalog of handmade leather
goods. Every product has its own indexable page with a "buy via Instagram" call to action. There
is no checkout, and the business owner edits the catalog through `/admin` without the developer.

Source of truth for decisions: [`docs/architecture-map.md`](docs/architecture-map.md) (foundation,
conventions), [`docs/adr/`](docs/adr/) (ADR-0001…0005), [`docs/idea-brief.md`](docs/idea-brief.md)
(product intent), [`docs/roadmap.md`](docs/roadmap.md) (steps and order). If this file and the map
disagree, the map wins: update this file.

## Commands

| What                                                | Command                                                 |
| --------------------------------------------------- | ------------------------------------------------------- |
| Dev server                                          | `npm run dev`                                           |
| Build (photo meta, static export to `out/`, images) | `npm run build`                                         |
| Serve the build                                     | `npm start`                                             |
| Unit + content-schema tests (Vitest)                | `npm test`                                              |
| e2e (Playwright against `out/`; build first)        | `npm run test:e2e`                                      |
| Lint / typecheck / format                           | `npm run lint` · `npm run typecheck` · `npm run format` |

CI (`.github/workflows/ci.yml`) runs lint → typecheck → test → build → e2e on every push and PR.
Node 26 (`.nvmrc`), npm.

## Stack (do not re-decide here; change via an ADR)

- Next.js 16 App Router, `output: 'export'`, `trailingSlash: true`: the whole site is static HTML (ADR-0001). TypeScript strict.
- next-intl 4, locales `uk` (default) and `en`, always locale-prefixed URLs (ADR-0004). Ukrainian's URL segment is `/ua/`; its locale code (`lang`, `hreflang`, content fields) stays `uk`.
- Content is JSON in git, validated by zod; the owner edits it with Sveltia CMS at `/admin` (ADR-0002).
- Tailwind CSS 4 with tokens in `src/app/globals.css`; shadcn/ui primitives go in `src/components/ui/`.
- Images: `next-image-export-optimizer` (WebP variants at build time). `next/image` optimization does not work in a static export. `npm run photo-meta` (run by `build` and `dev`) measures each product photo's size and average colour into `.cache/photo-meta.json`; the content layer adds them to the photos. Pages never read photos themselves.
- Hosting: Cloudflare Pages free plan, rebuilds on push (ADR-0003). `public/_redirects` sends `/` to `/ua/` and old `/uk/*` to `/ua/*`.

## Layout

| Module       | Path                                                                                     | Responsibility                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| routes       | `src/app/[locale]/`                                                                      | Pages per locale (home, `catalog/`, `catalog/[category]/`, `products/[slug]/`); real root layout with `<html lang>` |
| seo          | `src/app/sitemap.ts`, `src/app/robots.ts`, `src/features/seo/`                           | Metadata builders, hreflang, canonical, JSON-LD                                                                     |
| catalog      | `src/features/catalog/`                                                                  | Listings, product card, product detail, Instagram CTA                                                               |
| content      | `src/lib/content/`                                                                       | Reads `content/**`, validates with zod, returns typed locale-resolved objects                                       |
| i18n         | `src/i18n/` (`routing.ts`, `navigation.ts`, `request.ts`) + `messages/{uk,en}.json`      | Locales, UI strings, locale-aware `Link`                                                                            |
| ui           | `src/components/ui/`, `src/components/`                                                  | Primitives and shared layout (header, footer, language switcher)                                                    |
| cms          | `public/admin/` (`index.html`, `config.yml`)                                             | Sveltia CMS collections mirroring the zod schemas                                                                   |
| content data | `content/products/`, `content/categories/`, `public/images/{products,categories,brand}/` | The owner's catalog (bags); edge cases live in `src/lib/content/__fixtures__/demo-catalog/`                         |

## Rules

- **Pages:** every page is a static route segment under `src/app/[locale]/`. Each dynamic segment exports `generateStaticParams` (locale × slug) and `dynamicParams = false`, and calls `setRequestLocale(locale)` with the locale from `routeLocale(params.locale)` (the segment is `ua`/`en`, the locale `uk`/`en`). No API routes, middleware, server actions or ISR: there is no server runtime.
- **Features** export server components from `src/features/<feature>/index.ts`. Features never import each other's internals. Imports go one way: routes → features → `lib/content`.
- **Content access:** only `src/lib/content/` reads `content/**`. Everything else calls its functions (`getProducts(locale)`, `getProductBySlug(slug, locale)`, `getCategories(locale)`), never `fs`.
- **Localized fields** are `{ uk, en }` objects. `uk` is required, and the `en` → `uk` fallback lives only in `resolveLocalized`.
- **IDs:** the public identity is the `slug`: lowercase latin kebab-case, the same in every locale, equal to the file name (`content/products/<slug>.json`). No numeric IDs.
- **Errors are build-time:** invalid content throws in `zod.parse` and fails the build. An unknown slug calls `notFound()`.
- **Schema changes** (there are no DB migrations) ship in ONE commit with `public/admin/config.yml` and the content (real and the `__fixtures__/demo-catalog` fixture). `src/lib/content/schema.test.ts` fails on drift.
- **i18n:** every user-facing string comes from `messages/{uk,en}.json` or from localized content fields. No hard-coded copy in components. Use `Link` from `@/i18n/navigation`, not `next/link` (the bilingual global 404 is the only exception).
- **SEO:** every page sets `generateMetadata` with title, description, canonical, `alternates.languages` (incl. `x-default`) and Open Graph. Product pages add JSON-LD `Product` with `offers.availability`. Absolute URLs come from `SITE_URL` in `src/lib/site.ts` (`NEXT_PUBLIC_SITE_URL`).
- **Delivery terms:** Nova Post, across Ukraine and abroad wherever Nova Post delivers (owner, 2026-12-11). EN pages state them honestly; the full terms live on the editable «Доставка та оплата» page.
- **Styling:** Tailwind utilities and shadcn/ui only. No CSS-in-JS, no CSS modules. Tokens are CSS variables in the `@theme` block of `src/app/globals.css`.
- **Client components** only for small interactivity (language switcher, gallery) and for loading media on demand (home page films, product photos after the main one and the related bags below, ADR-0005). Everything else is a server component rendered at build time.
- **Tests:** Vitest `*.test.ts` next to the code. Playwright specs in `e2e/` run against the built `out/`: smoke and SEO checks.

## Where new things go

- A new page type → `src/app/[locale]/<route>/page.tsx` with `generateStaticParams` + `generateMetadata`, modelled on `src/app/[locale]/page.tsx`.
- A new content type → a zod schema in `src/lib/content/schema.ts`, files under `content/<type>/`, a collection in `public/admin/config.yml`, access functions in `src/lib/content/index.ts`.
- A new UI component → composed from `src/components/ui/`, placed in `src/features/<feature>/components/`.
- A listing → order and visibility from `src/lib/content/listing.ts`; listing links via `ListingLink` (`src/components/listing-link.tsx`).
- A 200-product check → `scripts/generate-listing-fixture.ts`, then build with `CONTENT_DIR=<fixture root>`. Only the CI `listing-budgets` job sets `CONTENT_DIR`.

## How to work

These rules lean towards care over speed; for a one-line fix, use judgment.

**1. Think before coding.**

- Say what you assume. If the request can be read two ways, name both and ask; do not pick one silently.
- Product questions (copy, prices, layout the owner sees) are the owner's: ask, do not guess. Guesses that ship anyway are listed in the PR under "Needs the owner's confirmation".
- Before deciding anything the docs already decide, read `docs/architecture-map.md` and the ADRs. To change such a decision, propose an ADR; do not work round it.
- If there is a simpler way than the one asked for, say so before building the longer one.

**2. Keep it simple.**

- Write the least code that does what was asked: no options, abstractions or "for later" hooks nobody asked for.
- Content is validated once, at build time, by zod. Do not re-check it downstream or handle cases the schema rules out.
- A client component is the exception (see Rules). Prefer a server component and plain CSS (Tailwind) over JavaScript.

**3. Make surgical changes.**

- Every changed line traces back to the request. Do not reformat, rename or "improve" code next to it.
- Match the style around you, even where you would write it differently.
- Remove what your own change made unused. Leave dead code you found alone and mention it as a follow-up.

**4. Work towards a check you can run.**

- Turn the task into something verifiable first: a bug gets a failing Vitest or Playwright test before the fix; a refactor keeps the tests green before and after.
- For several steps, write a short plan with the check for each step.
- Done means the whole gate passes: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e`.
- Visible changes are checked on the built site at phone widths (360 to 412 px: most visitors come from Instagram on a phone) and on desktop, with a screenshot.
- Do not add weight to the first screen: large images and scripts load only when the visitor asks for them.

**5. Ship carefully.**

- All work goes to `dev`, the working branch: commit there, or on a short-lived branch merged into `dev`. Every push to `dev` runs CI and gets a Cloudflare Pages preview.
- `main` is the live site. It changes only through a release PR `dev` → `main`, opened and merged with the user's OK. Never push to `main` directly.
- Do not stack PRs on each other's branches: PR #12 was merged into PR #11's branch after #11 had landed, and never reached `main`.
- Report what was checked and what was not. A CI failure in an environment you cannot reproduce gets a reproduction (or a simulation) before the fix.
