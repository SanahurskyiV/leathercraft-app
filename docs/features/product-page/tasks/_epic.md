# Epic — product-page

> **Spec:** [spec.md](../spec.md) · **Design:** [sad.md](../sad.md) · **Data model:** [data-model.md](../data-model.md) · **UX flows:** [ux-flows.md](../ux-flows.md) · **ADRs:** [adr/](../adr/) · **API:** none (static site, no contract — `api` stage skipped as N/A)

## Goal

Every visible catalog product gets a prebuilt, indexable page in Ukrainian and English with photos, price, honest availability, details, lead time and name embossing, ending in a Direct handoff that names the exact item (spec §2). A visible product that breaks a publication rule stops the publication with a plain-Ukrainian reason instead of reaching the live site (spec US-08).

## Scope

- **In:** content layer (`src/lib/content/`: schema v2, visibility split, site settings, publication rules), CMS config and demo content, publication gate + address guard scripts, the `catalog` feature (product page, ready message, Direct handoff island), product metadata in `src/features/seo/`, cache headers, commit-id meta, CI (full history, gate, Lighthouse, freshness), e2e.
- **Out (spec §3):** cart / payment / orders; colour or variant choice; catalog, category and home listings (roadmap step 3); full English translation, delivery terms, sitemap, hreflang, JSON-LD (steps 4–6); a «last updated» date; editing screens and the editor's strict checks (step 7).

## Task map

```mermaid
flowchart LR
    T1["T1 domain: content-schema-v2"]
    T2["T2 domain: publication-rules-reasons"]
    T3["T3 infra: address-guard"]
    T4["T4 app: publication-gate-script"]
    T5["T5 domain: ready-direct-message"]
    T6["T6 ui: product-page-route"]
    T7["T7 ui: direct-handoff-island"]
    T8["T8 ui: product-page-metadata"]
    T9["T9 wiring: cache-headers-commit-id"]
    T10["T10 wiring: ci-gate-and-lighthouse"]
    T11["T11 wiring: freshness-check"]
    T12["T12 tests: product-page-e2e"]
    T1 --> T2
    T1 --> T3
    T2 --> T4
    T3 --> T4
    T1 --> T5
    T1 --> T6
    T5 --> T7
    T6 --> T7
    T6 --> T8
    T4 --> T10
    T6 --> T10
    T9 --> T11
    T7 --> T12
    T8 --> T12
    T9 --> T12
```

- **Wave 1:** T1, T9
- **Wave 2:** T2, T3, T5, T6, T11
- **Wave 3:** T4, T7, T8
- **Wave 4:** T10, T12

Parallel branches: wave 1 runs T1 and T9 side by side; wave 2 runs T2, T3, T5, T6 and T11. Lanes that `implement` serializes because their `files_hint` overlap: `messages/{uk,en}.json` (T5, T6, T7, T8), `product-page.tsx` (T6, T7), the route `page.tsx` (T6, T8), `package.json` (T4, T10), `ci.yml` (T10, T11).

## Tasks

See [tracker.md](./tracker.md) for status. Machine contract: [tasks.json](../tasks.json).

| # | Task | Layer | Blocked by | DoD (short) |
|---|---|---|---|---|
| T1 | [Extend the content schema: hidden flag, product details, site settings, CMS and demo content](./content-schema-v2.md) | domain | — | `npm test` passes, including the extended CMS drift test and the new fixtures |
| T2 | [Turn publication-rule violations into plain-Ukrainian reasons per product and field](./publication-rules-reasons.md) | domain | T1 | unit tests over the fixtures assert the exact product + field of every reason for AC-03, AC-04, AC-08, AC-09 |
| T3 | [Guard page addresses against reuse and renames using git history](./address-guard.md) | infra | T1 | scratch-repo tests pass for: reuse → fail, rename → fail, hide/show → pass, draft recreate → pass, no history → fail closed |
| T4 | [Run the publication gate before every build and write reasons to the CI job summary](./publication-gate-script.md) | app | T2, T3 | test asserts non-zero exit + expected summary lines on the broken fixture set, and exit 0 on the demo content |
| T5 | [Compose the ready Direct message per availability, embossing and locale](./ready-direct-message.md) | domain | T1 | unit tests cover all 12 combinations and assert the product name and the page link are always present |
| T6 | [Build the product page route and its server component for every availability state](./product-page-route.md) | ui | T1 | `npm run build` emits `out/{uk,en}/products/<slug>/index.html` for each visible demo product and none for the hidden draft |
| T7 | [Build the Direct handoff island: copy button, Direct link and visible message](./direct-handoff-island.md) | ui | T5, T6 | e2e (T12) or component test: clicking «Copy message» puts the exact ready message on the clipboard; the link points at `ig.me/m/<handle>` |
| T8 | [Set product page title, description, canonical and share preview card](./product-page-metadata.md) | ui | T6 | unit test asserts title, description, canonical and OG image per locale; the canonical depends only on locale + slug |
| T9 | [Revalidate HTML on every request and stamp each page with the build's commit id](./cache-headers-commit-id.md) | wiring | — | `out/_headers` contains the rules; a test or e2e asserts the HTML rule and the commit meta tag on a built page |
| T10 | [Extend CI with full-history checkout, the publication gate and Lighthouse budgets](./ci-gate-and-lighthouse.md) | wiring | T4, T6 | a CI run on the branch is green; a deliberately broken demo product makes the gate step fail with its reason in the summary |
| T11 | [Poll the live product page after deploy and record commit-to-live latency](./freshness-check.md) | wiring | T9 | unit test covers match, over-target match and timeout; the CI step runs on main only |
| T12 | [Cover the product page states, hidden-product 404 and handoff in Playwright e2e](./product-page-e2e.md) | tests | T7, T8, T9 | `npm run build && npm run test:e2e` passes locally and in CI |

## Risks / Hard rules

- Only `src/lib/content/` reads `content/**`; the scripts use its functions (CLAUDE.md).
- Schema, `public/admin/config.yml` and demo content change in one commit (T1).
- No server runtime: no API routes, middleware, server actions or ISR (repo ADR-0001).
- Every user-facing string comes from `messages/{uk,en}.json` or localized content; owner text renders as text only (sad §8).
- The Direct handoff is the only client island (sad §8).
- Deliberate deviation: no hreflang / JSON-LD on the product page in this step (sad §2).
- Device behaviour of the Direct link and clipboard is unverified; test on real phones before the owner demo (sad §11, ADR-0004) — manual, not a task.
