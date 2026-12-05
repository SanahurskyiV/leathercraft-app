---
status: Draft
owner: "developer (QA)"
reviewers: ["developer (implementer)", "developer (Tech Lead)"]
updated_at: "2026-12-04"
feature_size: "M"
---

# Test plan — product-page

Every visible product gets a prebuilt uk + en page showing its state, details and a Direct handoff that names the item. A visible product that breaks a publication rule stops the publication with a plain-Ukrainian reason. A hidden product leaves no trace on the site.

> **Inputs:** [spec.md](./spec.md) §5, §6 · [sad.md](./sad.md) §6 flows 1–6, §10 · [data-model.md](./data-model.md) · [ux-flows.md](./ux-flows.md) · [tasks.json](./tasks.json). Levels confirmed with the developer on 2026-12-04.

## Levels

There is no database or server runtime. The real dependencies are the **content files**, the **git history** and the **built static site** (`out/`), so "integration" means running against real files, a real repository or the real build output, never a mocked file system or a mocked history.

| Level | Scope | Strategy (generic — no tool names) |
|---|---|---|
| Unit | Pure logic: content schemas and normalisation, the visible/hidden split, publication-rule → reason mapping, ready-message composition, metadata builder, freshness polling decision. | In-memory over JSON fixtures; no file system writes, no network. |
| Integration | The publication gate and the address guard against real dependencies they own: a throwaway content folder, a throwaway git repository, and the built site's files. | Ephemeral real dependency: a temp directory with fixture files / a scratch git repo created per test, deleted after. No mocked `fs` or `git`. |
| Contract | <!-- N/A: no API or event boundary — the site is static HTML, and the CMS ↔ schema boundary is covered by the existing schema-drift unit test --> | — |
| E2E | The post-deploy freshness flow (sad §6 flow 6) against the live site, once it exists (roadmap step 8). | A separate CI job on pushes to main polls the live product page with caching bypassed; a newer commit that contains the pushed one also counts. |
| Load | <!-- N/A: no throughput or concurrency NFR — see «NFR validation» below --> | — |
| Component | Product page server component per availability state and the Direct handoff island. | Render in a component harness with fixture products and stubbed translations; assert rendered text, absent rows and handoff behaviour (clipboard allowed / refused). |
| Visual-regression | <!-- N/A: the visual identity is not set yet (design-system comes later); a baseline now would churn with every style change. Revisit after design-system. --> | — |
| E2E-through-UI | One pass per state over the built static site (`out/` served locally), uk and en, following the ux-flows paths. | The site is built from the demo content (T1) and served from a temp port; the browser opens real addresses. |

## AC coverage

| AC (spec.md §5) | Test name (intent-based) | Level | Expected outcome |
|---|---|---|---|
| AC-01 in stock, full details | `in-stock product renders every decision detail` | component | name, 3 photos, price in hryvnias, «in stock», description, materials, dimensions, 2 colours, gift-wrapping note, Direct handoff are all present |
| AC-01 | `in-stock demo page shows every detail on the built site` (uk + en) | e2e-through-UI | the same elements on `/<locale>/products/demo-bifold-wallet/`; English page has English interface text |
| AC-02 buy via Direct | `in-stock ready message names the product and links to its page` | unit | message is a buy request containing the product name and the absolute page address |
| AC-02 | `Direct handoff copies the ready message and links to the brand's Direct` | e2e-through-UI | tapping «Write in Direct» / «Copy message» leaves the exact message on the clipboard; the link points at the brand's Direct address |
| AC-03 publication stopped (error) | `missing name, description, availability or bad price yields a reason per product and field` | unit | one reason for each broken field, naming the product and the field, in Ukrainian |
| AC-03 | `gate stops the build and writes reasons to the job summary` | integration | gate run on a broken fixture set exits with failure; the summary lists product + field + reason; on the valid demo set it passes |
| AC-04 no photos (invariant) | `visible product without photos is rejected` | unit | reason says the product needs at least one photo |
| AC-04 | `gate stops the build for a visible product without photos` | integration | failure exit; the reason in the summary |
| AC-05 hidden → not found (authorization) | `hidden products never leave the content layer` | unit | no public content function returns a hidden product, by slug or in lists |
| AC-05 | `hidden product address shows not-found with no trace` | e2e-through-UI | the hidden demo draft's address returns not found; the product's name appears nowhere on the response; no page for it exists in the build output |
| AC-06 sold out | `sold-out ready message asks about a similar item` | unit | message is a similar-item question naming the product, no initials invitation |
| AC-06 | `sold-out page keeps details and drops price and notes` | component | photos, description, details and «sold out» shown; no price, lead time, embossing or gift-wrapping note; action reads «ask about a similar item» |
| AC-06 | `sold-out demo page on the built site` | e2e-through-UI | same, plus the handoff carries the similar-item message |
| AC-07 made to order + embossing | `made-to-order message is an order request inviting initials` | unit | order request naming the product, inviting initials |
| AC-07 | `made-to-order page shows lead time and embossing note` | component | «made to order», «ready in about 14 days», embossing note |
| AC-07 | `made-to-order demo page on the built site` | e2e-through-UI | same on `/<locale>/products/demo-card-holder/` |
| AC-08 made to order without lead time (invariant) | `made-to-order product without lead time is rejected` | unit | reason says a made-to-order product must state how many days it takes |
| AC-08 | `gate stops the build for a missing lead time` | integration | failure exit; reason in the summary |
| AC-09 missing category (cross-context) | `product pointing to a missing category is rejected` | unit | reason names the product and the missing category |
| AC-09 | `gate stops the build after a category file is removed` | integration | in the temp content folder, deleting the category a visible product names makes the gate fail with that reason |
| AC-10 fresh state on a shared link | `built pages revalidate on every request and carry the commit id` | integration | the built headers rule sets HTML to revalidate on each request, hashed assets immutable and product photos to `max-age=600` with `stale-while-revalidate`; every built page carries the build's commit id |
| AC-10 | `live page serves the pushed commit within the bound` | e2e | after a deploy, the live product page serves the pushed commit id; the delay is recorded; over 15 minutes fails the check (active from roadmap step 8) |
| AC-11 stable address | `canonical depends only on locale and address` | unit | changing name or price leaves the canonical unchanged; title and description name the product and the brand in the page's language |
| AC-11 | `address guard rejects reuse and renames of published addresses` | integration | on a scratch git repo: a renamed published file fails, a published address reused by another product fails, hide → show passes, an edited name/price passes |
| AC-12 no Instagram (error) | `handoff still offers the message and profile name when Direct can't open` | component | profile name and the visible message are rendered; «Copy message» copies in one action; when the clipboard is refused the message stays visible and selectable |
| AC-12 | `copy works without leaving the page` | e2e-through-UI | with no Instagram app (desktop browser), «Copy message» copies the message and the page stays open; the profile name is visible |
| AC-13 empty optional details | `blank optional fields are treated as absent` | unit | `""`, `{ "uk": "" }` and blank colour entries resolve to absent |
| AC-13 | `page leaves out empty details entirely` | component | no row, label or placeholder for materials, dimensions or colours; everything else from AC-01 shown |
| AC-14 hidden incomplete draft (invariant) | `hidden incomplete product passes, becomes rejected when made visible` | unit | no reason while hidden; reasons for price and photos once `hidden` is removed |
| AC-14 | `gate passes with a hidden incomplete draft and builds no page for it` | integration | gate run on the demo content (which holds the hidden draft) passes; the build output has no page at its address |

## Edge cases / error paths

Dedicated rows above for each error / authorization AC: AC-03, AC-05, AC-12. Further cases the spec and sad §6 imply:

- Several visible products broken at once → expected: every reason is reported in one run, not just the first.
- Hidden product with a wrongly typed field (e.g. a price written as text) → expected: the base shape check fails the gate, naming the file and field.
- Slug field edited so it no longer matches the file name → expected: the gate fails, naming the product.
- Lead time set on an in-stock product → expected: accepted and not shown.
- Photo with an empty description → expected: the product name is its alt text in the page's language (QG-4: every gallery image on uk and en has non-empty alt).
- English page, English field empty → expected: Ukrainian text is shown; interface text stays English.
- Sold-out product with embossing offered → expected: no embossing note and no initials invitation.
- Owner text containing markup characters → expected: shown as plain text, nothing runs as page code.
- Hidden draft deleted and recreated under a corrected address before ever being visible → expected: the address guard passes.
- Shallow clone where the full history cannot be fetched → expected: the gate fails closed with «the address check could not run».
- `content/site.json` missing or the Instagram handle invalid → expected: the build fails, naming the file and field.
- Clipboard refused inside an in-app browser → expected: the message stays visible and selectable (manual device check, sad §11; automated part covered by the AC-12 component row).
- Freshness check before the live site exists → expected: the job is switched off and CI stays green.
- A share card for a sold-out product → expected: main photo and name, no price.

## Test data

- **Seed strategy:** JSON fixtures in `src/lib/content/__fixtures__/` matching the data-model entities (list in [data-model.md](./data-model.md) §Test fixtures: in-stock full, in-stock no details, visible no photos, made to order without lead time, in stock with lead time, unknown category, hidden incomplete, photo without alt, site settings valid / bad handle, and the existing broken product). The e2e-through-UI suite uses the real demo content backfilled by T1 (in stock, made to order, sold out, hidden draft). No personal data; the fixture handle is `example_brand`.
- **Integration dependency:** a temp content folder copied from the fixtures, and a scratch git repository with scripted commits for the address guard. Both are real; nothing is mocked.
- **Cleanup boundary:** per test for temp folders and scratch repositories (created in the system temp dir, removed in teardown). Per suite for the built site: built once, served from a temp port, stopped after the suite. Tests never write into the repo's own `content/`.

## NFR validation (load)

<!-- N/A: no numeric NFR to load-test. The site is static files on a CDN; spec §6 has no throughput or concurrency target. -->

The numeric NFRs in spec §6 are page-quality budgets and a latency bound. They are checked as follows:

- Largest Contentful Paint (mobile) ≤ 2.9 s → a mobile page-quality audit of the built in-stock demo page (3 photos) on every CI run, failing above 2.9 s (was 2.5 s; raised by visual-identity spec §6, 2026-12-05).
- First-view page weight ≤ 500 KB → the same audit's transfer-size measure, failing above 500 KB.
- Accessibility score ≥ 95 and on-page search score = 100 → the same audit, failing below either threshold.
- Publication latency ≤ 5 min median, ≤ 10 min worst → the AC-10 e2e row records each commit-to-live delay; CI fails above 15 min (sad §6 flow 6). The median is reviewed from those records.
- Site availability ≥ 99.9% monthly → an external uptime monitor on one product page, reviewed monthly (operations, not a test suite).

## CI placement

- **On every push and PR:** unit, component, integration (all fast and local), then build, the e2e-through-UI suite on the built site, and the page-quality audit. A static site with demo content keeps these within a few minutes.
- **After a deploy to the default branch:** the AC-10 e2e freshness check, switched on once the live preview exists (roadmap step 8).
- **Manual, before the owner demo:** the Direct link and clipboard on real phones, with and without the Instagram app and inside its in-app browser (sad §11, ADR-0004).
