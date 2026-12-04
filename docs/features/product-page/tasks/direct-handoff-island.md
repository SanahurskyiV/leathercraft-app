---
id: T7
title: "Build the Direct handoff island: copy button, Direct link and visible message"
layer: "ui"
deps: ["T5", "T6"]
blocks: ["T12"]
acs: ["AC-02", "AC-06", "AC-07", "AC-12"]
files_hint: ["src/features/catalog/components/direct-handoff.tsx", "src/features/catalog/product-page.tsx", "messages/uk.json", "messages/en.json"]
owner: "developer"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T7 — Build the Direct handoff island: copy button, Direct link and visible message

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T5 — Compose the ready Direct message per availability, embossing and locale, T6 — Build the product page route and its server component for every availability state · **Blocks:** T12 — Cover the product page states, hidden-product 404 and handoff in Playwright e2e · **Wave:** 3 (after T5, T6).
- **Lane:** shares `messages/en.json, messages/uk.json` with T5; `messages/en.json, messages/uk.json, src/features/catalog/product-page.tsx` with T6; `messages/en.json, messages/uk.json` with T8 — serialized.

## Why (user story)

> _US-02: Buy in Direct with the item named_
>
> **As a** visitor
> **I want** the buy action to open a conversation with the brand that already names this product
> **So that** I don't have to describe or screenshot the item I chose
>
> — `spec.md §4, US-02, verbatim` · full text: [spec.md](../spec.md)

> _US-04: Ask about a sold-out item_
>
> **As a** visitor
> **I want** a sold-out product's page to stay reachable, say it's sold out, and let me ask about a similar item
> **So that** an old link or search result still leads to a conversation instead of a dead end
>
> — `spec.md §4, US-04, verbatim` · full text: [spec.md](../spec.md)

This task carries the chosen item into Direct, or lets the visitor leave with the message and the profile name when Direct can't open.

## Inlined context

> **Chosen:** Option 1. [Two visible controls side by side: a «Copy message» button that copies the ready message and keeps the visitor on the page, and a «Write in Direct» link to `ig.me/m/<handle>` that also tries to copy the message in the same tap. The message is always shown as selectable text beside the brand's profile name. On desktop the link goes to the profile.] Where the clipboard write is refused, the visitor selects the visible text by hand instead.
>
> — `adr/0004, Option 1 + Decision outcome, abridged` · full text: [0004-copy-the-ready-message-and-open-the-ig-me-direct-link-with-a-visible-fallback.md](../adr/0004-copy-the-ready-message-and-open-the-ig-me-direct-link-with-a-visible-fallback.md)

> alt phone with the Instagram app
>     Visitor->>Web: taps «Write in Direct»
>     Web->>Web: tries to copy the ready message in the same tap
>     Web->>IG: opens the brand's Direct link
> else no app, not signed in, or desktop
>     Visitor->>Web: taps «Copy message»
>     alt clipboard allowed
>         Web-->>Visitor: message copied, visitor stays on the page
>     else clipboard refused
>         Visitor->>Web: selects the visible message by hand
>     end
>
> — `sad.md §6, Critical flow 1, abridged` · full text: [sad.md](../sad.md)

> Client code — Server components by default. The Direct handoff is the only client island in this feature
>
> — `sad.md §8, Client code, verbatim` · full text: [sad.md](../sad.md)

> **i18n:** every user-facing string comes from `messages/{uk,en}.json` or from localized content fields. No hard-coded copy in components. Use `Link` from `@/i18n/navigation`, not `next/link` (the bilingual global 404 is the only exception).
>
> — `CLAUDE.md §Rules, i18n, verbatim` · full text: [CLAUDE.md](../../../../CLAUDE.md)

**Reuse:** `button` from `src/components/ui/` (added in T6); message text from T5's `buildReadyMessage`; handle from `getSiteSettings()` (T1). Sold-out label is «ask about a similar item» instead of the buy label.

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

Reads `content/site.json` `instagramHandle` (via the content layer). No schema change.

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

### AC-12 — error

> **Given** a visitor on a product page who is not signed in to Instagram or has no Instagram account
> **When** the visitor chooses the Direct handoff
> **Then** the page still shows the brand's Instagram profile name and lets the visitor copy the ready message in one action, so the visitor leaves with the product named and knows where to send it
>
> — `spec.md §5, AC-12, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Client component with props `{ message, handle, soldOut }` rendering the visible selectable message, the profile name, «Copy message» and «Write in Direct» — `src/features/catalog/components/direct-handoff.tsx`
- [ ] Copy via `navigator.clipboard.writeText`, with a visible «copied» state and no error when refused — `direct-handoff.tsx`
- [ ] Link: `https://ig.me/m/<handle>` on touch devices, `https://www.instagram.com/<handle>/` on desktop; copy attempted in the same tap — `direct-handoff.tsx`
- [ ] Mount it in the product page slot with the server-built message — `src/features/catalog/product-page.tsx`
- [ ] Labels in both languages — `messages/{uk,en}.json` (`ProductPage.handoff`)

## Edge cases

| Case | Behaviour |
|---|---|
| Clipboard refused (e.g. in-app browser) | message stays visible and selectable; no broken state |
| Desktop | link opens the brand profile, copy button works |
| Not signed in / no account (AC-12) | profile name and copy button are on the page |
| Sold out (AC-06) | action reads «ask about a similar item»; message is the similar-item question |
| JavaScript disabled | message and profile name still visible (server-rendered) |

## Definition of Done

- [ ] e2e (T12) or component test: clicking «Copy message» puts the exact ready message on the clipboard; the link points at `ig.me/m/<handle>`
- [ ] the island is the only `"use client"` file added by this feature
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` + `npm test` clean
