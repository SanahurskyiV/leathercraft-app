---
id: T3
title: "Guard page addresses against reuse and renames using git history"
layer: "infra"
deps: ["T1"]
blocks: ["T4"]
acs: ["AC-11"]
files_hint: ["scripts/check-addresses.ts", "scripts/check-addresses.test.ts", "src/lib/content/index.ts"]
owner: "developer"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T3 — Guard page addresses against reuse and renames using git history

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T1 — Extend the content schema: hidden flag, product details, site settings, CMS and demo content · **Blocks:** T4 — Run the publication gate before every build and write reasons to the CI job summary · **Wave:** 2 (after T1).
- **Lane:** shares `src/lib/content/index.ts` with T1 — serialized.

## Why (user story)

> _US-07: Find the product in search_
>
> **As a** search visitor
> **I want** each product to have its own page whose title and description name the item and the brand
> **So that** a search result tells me what I'll find before I open it
>
> — `spec.md §4, US-07, verbatim` · full text: [spec.md](../spec.md)

This task keeps a published address bound to its product for good, so shared links and search results keep opening the same item.

## Inlined context

> **Chosen:** Option 1. [File name = address, fixed at creation. An address guard inside the publication gate checks git history for reuse and renames, in the Cloudflare build and in CI.] The build first fetches the full history when the clone is shallow; if the history can't be read, the gate fails closed and the publication stops. Correcting an address before first publication is done by deleting and recreating the hidden draft.
>
> — `adr/0003, Decision outcome + Option 1, abridged` · full text: [0003-use-the-product-file-name-as-the-permanent-page-address-and-guard-reuse-in-the-publication-gate.md](../adr/0003-use-the-product-file-name-as-the-permanent-page-address-and-guard-reuse-in-the-publication-gate.md)

> G->>D: read every address ever published from the history
> opt the clone is shallow
>     G->>D: fetch the full history
> end
> G->>G: compare current file names with past addresses and their products
> else an address is reused or a published file is renamed (AC-11)
>     G-->>C: fail, naming the product and the address it conflicts with
> else the full history cannot be read
>     G-->>C: fail closed, the address check could not run
>
> — `sad.md §6, Flow 5 steps 10–13 + branches, abridged` · full text: [sad.md](../sad.md)

> Published addresses — derived from git history of `content/products/` on the deployed branch: an address counts as published once any commit holds its file with `hidden` not `true`
>
> — `data-model.md §Indexes, Published addresses, verbatim` · full text: [data-model.md](../data-model.md)

> **Content access:** only `src/lib/content/` reads `content/**`. Everything else calls its functions (`getProducts(locale)`, `getProductBySlug(slug, locale)`, `getCategories(locale)`), never `fs`.
>
> — `CLAUDE.md §Rules, Content access, verbatim` · full text: [CLAUDE.md](../../../../CLAUDE.md)

**How to respect it here:** the script reads history with `git`, but parses each historical blob through a parser exported by `src/lib/content/` (e.g. `parseProductFile(raw)`), never with its own schema.

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

Reads `slug` / file name and `hidden` of every historical version of `content/products/*.json`. No schema change.

— `data-model.md §Indexes, Published addresses, abridged` · full text: [data-model.md](../data-model.md)

## API contract

Internal — no API surface. (This feature has no HTTP API: every page is prebuilt static HTML, repo ADR-0001.)

## Acceptance criteria

### AC-11 — domain invariant

> **Given** a published product
> **When** the business owner changes its name or price and the change is published
> **Then** the product keeps the same page address, so existing shared links and search results still open it, and the page's title and description name the product and the brand in the page's language
>
> — `spec.md §5, AC-11, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Export a pure parser for one product file from the content layer — `src/lib/content/index.ts`
- [ ] Detect a shallow clone (`git rev-parse --is-shallow-repository`) and run `git fetch --unshallow`; on failure return a fail-closed result — `scripts/check-addresses.ts`
- [ ] Walk `git log --name-status` over `content/products/` to build the set of published addresses (file present with `hidden` not `true` in some commit) — `scripts/check-addresses.ts`
- [ ] Report a rename or deletion of a published file, and a published address reused by a different product, as `Reason`s (Ukrainian, product + address) — `scripts/check-addresses.ts`
- [ ] Tests on a scratch git repo created in a temp dir — `scripts/check-addresses.test.ts`

## Edge cases

| Case | Behaviour |
|---|---|
| Hidden draft deleted and recreated under a new name, never visible | pass (allowed correction, ADR-0003) |
| Published product renamed (file moved) | fail, naming the product and both addresses |
| Published product deleted, another product later created with its address | fail, address reused |
| Published product only hidden (file kept) | pass; address comes back unchanged when shown again |
| Shallow clone and `fetch --unshallow` fails | fail closed: «перевірку адрес не вдалося виконати» |
| Title or price changed (AC-11) | pass, address unchanged |

## Definition of Done

- [ ] scratch-repo tests pass for: reuse → fail, rename → fail, hide/show → pass, draft recreate → pass, no history → fail closed
- [ ] the script uses the content layer's parser, not its own schema
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` + `npm test` clean
