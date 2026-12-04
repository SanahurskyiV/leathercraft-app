---
id: T5
title: "Compose the ready Direct message per availability, embossing and locale"
layer: "domain"
deps: ["T1"]
blocks: ["T7"]
acs: ["AC-02", "AC-06", "AC-07"]
files_hint: ["src/features/catalog/ready-message.ts", "src/features/catalog/ready-message.test.ts", "messages/uk.json", "messages/en.json"]
owner: "developer"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T5 — Compose the ready Direct message per availability, embossing and locale

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T1 — Extend the content schema: hidden flag, product details, site settings, CMS and demo content · **Blocks:** T7 — Build the Direct handoff island: copy button, Direct link and visible message · **Wave:** 2 (after T1).
- **Lane:** shares `messages/en.json, messages/uk.json` with T6; `messages/en.json, messages/uk.json` with T7; `messages/en.json, messages/uk.json` with T8 — serialized.

## Why (user story)

> _US-02: Buy in Direct with the item named_
>
> **As a** visitor
> **I want** the buy action to open a conversation with the brand that already names this product
> **So that** I don't have to describe or screenshot the item I chose
>
> — `spec.md §4, US-02, verbatim` · full text: [spec.md](../spec.md)

This task produces the text the visitor sends, so the owner never has to ask which item.

## Inlined context

> ready-message.ts — builds the ready Direct message per availability × embossing × locale
>
> — `sad.md §5, src/features/catalog/ready-message.ts, verbatim` · full text: [sad.md](../sad.md)

> Ready Direct message: written in the page's language and always names the product and links to its page. In stock: a request to buy. Made to order: an order request. Sold out: a question about a similar item. Whenever name embossing is offered and the product is not sold out, the message invites the visitor to add the initials they want.
>
> — `spec.md §5, Product rules — Ready Direct message, verbatim` · full text: [spec.md](../spec.md)

> alt in stock
>     C->>C: show price and gift-wrapping note, compose a buy request message
> else made to order
>     C->>C: ... compose an order request message
> else sold out
>     C->>C: ... compose a similar-item question
> end
> opt name embossing offered and not sold out
>     C->>C: add the embossing note and invite initials in the message
>
> — `sad.md §6, Flow 3 loop, abridged` · full text: [sad.md](../sad.md)

> **i18n:** every user-facing string comes from `messages/{uk,en}.json` or from localized content fields. No hard-coded copy in components. Use `Link` from `@/i18n/navigation`, not `next/link` (the bilingual global 404 is the only exception).
>
> — `CLAUDE.md §Rules, i18n, verbatim` · full text: [CLAUDE.md](../../../../CLAUDE.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

Reads `title` (localized), `availability`, `embossing`, and the page URL `/<locale>/products/<slug>/` built from `SITE_URL`. No schema change.

— `data-model.md §Entities, product, abridged` · full text: [data-model.md](../data-model.md)

## API contract

Internal — no API surface. (This feature has no HTTP API: every page is prebuilt static HTML, repo ADR-0001.)

## Acceptance criteria

### AC-02 — happy path

> **Given** a visitor is on a published in-stock product's page
> **When** the visitor chooses the Direct handoff
> **Then** a Direct conversation with the brand opens, and a ready message containing the product name and the link to its page is available to send without retyping it
>
> — `spec.md §5, AC-02, verbatim` · full text: [spec.md](../spec.md)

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

## Checklist

- [ ] Message templates (buy / order / similar-item, initials invitation) in both languages — `messages/uk.json`, `messages/en.json` (namespace `ProductPage.message`)
- [ ] Pure function `buildReadyMessage({ title, url, availability, embossing }, t)` — `src/features/catalog/ready-message.ts`
- [ ] Absolute page URL from `SITE_URL` with the trailing slash — `ready-message.ts`
- [ ] Unit tests for the 3 states × embossing on/off × 2 locales — `ready-message.test.ts`

## Edge cases

| Case | Behaviour |
|---|---|
| Sold out with embossing offered | similar-item question, no initials invitation |
| English page, empty English title | message names the Ukrainian title |
| Title with quotes or `<` characters | kept as plain text |

## Definition of Done

- [ ] unit tests cover all 12 combinations and assert the product name and the page link are always present
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` + `npm test` clean
