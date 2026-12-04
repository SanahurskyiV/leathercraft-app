---
id: T12
title: "Cover the product page states, hidden-product 404 and handoff in Playwright e2e"
layer: "tests"
deps: ["T7", "T8", "T9"]
blocks: []
acs: ["AC-01", "AC-05", "AC-06", "AC-07", "AC-12", "AC-13"]
files_hint: ["e2e/product-page.spec.ts"]
owner: "developer"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T12 — Cover the product page states, hidden-product 404 and handoff in Playwright e2e

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T7 — Build the Direct handoff island: copy button, Direct link and visible message, T8 — Set product page title, description, canonical and share preview card, T9 — Revalidate HTML on every request and stamp each page with the build's commit id · **Blocks:** — · **Wave:** 4 (after T7, T8, T9).
- **Lane:** own lane.

## Why (user story)

> _US-01: Decide from the page alone_
>
> **As a** search visitor
> **I want** to see the product's photos, price, availability, materials, dimensions and colours on one page
> **So that** I can decide whether I want it without first asking in Instagram
>
> — `spec.md §4, US-01, verbatim` · full text: [spec.md](../spec.md)

> _US-05: Hide a product without deleting it_
>
> **As a** business owner
> **I want** to mark a product hidden
> **So that** I can prepare it in advance or take it off the site without losing its photos and text
>
> — `spec.md §4, US-05, verbatim` · full text: [spec.md](../spec.md)

This task proves on the built site that each state renders as specified and a hidden product leaves no trace.

## Inlined context

> **Tests:** Vitest `*.test.ts` next to the code. Playwright specs in `e2e/` run against the built `out/`: smoke and SEO checks.
>
> — `CLAUDE.md §Rules, Tests, verbatim` · full text: [CLAUDE.md](../../../../CLAUDE.md)

> **How verify:** a content-schema test plus an e2e check that every gallery image on the uk and en pages has non-empty alt text, falling back to the product name.
>
> — `sad.md §10, QG-4, verbatim` · full text: [sad.md](../sad.md)

**Demo content (T1):** `demo-bifold-wallet` in stock with full details, `demo-card-holder` made to order 14 days + embossing, `demo-sold-out-*`, hidden `demo-draft-*`. AC-13 (empty details) uses a demo product or a fixture page with empty details — pick the in-stock demo with no details if T1 added one, otherwise assert on the sold-out / card-holder page whose details are empty.

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface. (This feature has no HTTP API: every page is prebuilt static HTML, repo ADR-0001.)

## Acceptance criteria

### AC-01 — happy path

> **Given** a published product in stock with three photos, a price, materials, dimensions and two colours
> **When** a search visitor opens its product page
> **Then** the visitor sees the product name, all three photos, the price in hryvnias, the label «in stock», the description, materials, dimensions, the two colours, the free gift wrapping note and the Direct handoff
>
> — `spec.md §5, AC-01, verbatim` · full text: [spec.md](../spec.md)

### AC-05 — authorization

> **Given** the business owner has marked a product hidden
> **When** any visitor opens that product's address, including an old shared link
> **Then** the visitor gets the site's "page not found" view with no trace of the product, and the product is not offered to search engines, because hiding it means withholding even the fact that it exists, while the owner keeps it intact in the catalog editor
>
> — `spec.md §5, AC-05, verbatim` · full text: [spec.md](../spec.md)

### AC-06 — happy path

> **Given** a published product whose availability is sold out
> **When** a visitor opens its product page
> **Then** the page still shows the product's photos, description and details with the label «sold out» and without a price, the buy action is replaced by «ask about a similar item», and that action opens Direct with a ready message naming the sold-out product
>
> — `spec.md §5, AC-06, verbatim` · full text: [spec.md](../spec.md)

### AC-07 — happy path

> **Given** a published made-to-order product with a lead time of 14 days and name embossing offered
> **When** a visitor opens its product page
> **Then** the visitor sees «made to order», «ready in about 14 days» and a note that name embossing is available, and the ready Direct message names the product as an order request and invites the visitor to add the initials they want
>
> — `spec.md §5, AC-07, verbatim` · full text: [spec.md](../spec.md)

### AC-12 — error

> **Given** a visitor on a product page who is not signed in to Instagram or has no Instagram account
> **When** the visitor chooses the Direct handoff
> **Then** the page still shows the brand's Instagram profile name and lets the visitor copy the ready message in one action, so the visitor leaves with the product named and knows where to send it
>
> — `spec.md §5, AC-12, verbatim` · full text: [spec.md](../spec.md)

### AC-13 — happy path

> **Given** a published in-stock product whose owner left materials, dimensions and colours empty
> **When** a visitor opens its product page
> **Then** the page shows no row, label or placeholder for those details, and everything else from AC-01 is shown as usual
>
> — `spec.md §5, AC-13, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] In-stock page (uk, en): name, 3 photos, price, «in stock», details, 2 colours, gift wrapping, handoff — `e2e/product-page.spec.ts`
- [ ] Made-to-order page: «made to order», «ready in about 14 days», embossing note, order message with initials — same file
- [ ] Sold-out page: no price / lead time / embossing / gift-wrapping, «ask about a similar item» — same file
- [ ] Hidden draft address returns 404 and the not-found view, no product name anywhere — same file
- [ ] Handoff: copy puts the message on the clipboard (grant permission), profile name visible, link href `ig.me/m/<handle>` — same file
- [ ] Every gallery `img` has non-empty `alt` on uk and en; empty-detail page has no detail labels — same file

## Edge cases

| Case | Behaviour |
|---|---|
| Clipboard permission denied in the test browser | message still visible and selectable (AC-12 fallback) |
| English page | interface strings are English |

## Definition of Done

- [ ] `npm run build && npm run test:e2e` passes locally and in CI
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` + `npm test` clean
