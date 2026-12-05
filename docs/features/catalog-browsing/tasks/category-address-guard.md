---
id: T5
title: "Extend the git address guard to freeze category addresses at first publication"
layer: "infra"
deps: ["T2"]
blocks: []
acs: ["AC-10", "AC-11"]
files_hint: ["scripts/check-addresses.ts", "scripts/check-addresses.test.ts"]
owner: "developer"
estimate: "L"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T5 — Extend the git address guard to freeze category addresses at first publication

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T2 — Implement the pure listing order and published-category functions in the content layer · **Blocks:** — · **Wave:** 3 (after T2).
- **Lane:** own lane.

## Why (user story)

> _US-08: Keep shared category links working_
>
> **As a** business owner
> **I want** a category's address to stay the same once it is published
> **So that** the links I put in my bio and stories keep working even if I rename the category
>
> — `spec.md §4, US-08, verbatim` · full text: [spec.md](../spec.md)

Enforces at the publication gate that a published category's link never changes and is never handed to another category, while a rename of its name passes.

## Inlined context

> **Category address:** the owner sets it when creating the category and may correct it until the category is first published (the first publication in which it holds a visible product). From then on it never changes, it comes back unchanged if the category is emptied and filled again, and it is never given to another category. Renaming a category does not change its address. Like a hidden product, a category without a visible product never stops a publication: an address it reuses is only checked once it gets its first visible product.
>
> — `spec.md §5, Listing rules «Category address», verbatim` · full text: [spec.md](../spec.md)

> **C — A category's address is its file name, frozen at first publication by the git address guard** ([ADR-0003](./adr/0003-use-the-category-file-name-as-the-frozen-address-and-extend-the-git-address-guard.md)). `scripts/check-addresses.ts` extends from products to categories: a category counts as published at the first commit whose whole catalog passes the gate while a visible product points to it. After that, renaming its file or giving its address to another category that holds a visible product stops the publication with a plain-Ukrainian reason (AC-10); before that the owner may correct it. Renaming the category's name never touches the address (AC-11). This is quality goal 2's enforcement point.
>
> — `sad.md §4, strategy C, verbatim` · full text: [sad.md](../sad.md)

> - **Published** = a commit on the deployed branch (first parent) whose whole catalog passes the publication rules and the address rules, and in which at least one visible product points to the category. The address the category has at that commit is its **first published address**.
> - A category lineage whose current file name differs from its first published address → stop, with a plain-Ukrainian reason naming both addresses.
> - A different category lineage at an address that was first published by another → stop, **only when it holds a visible product** at the checked commit; an empty or all-hidden category never stops a publication.
> - Renaming a category (its `title`) never touches the address. Emptying and refilling keeps the file and so the address.
> - Lineage = git rename/modify history; a re-added file with the content of any deleted version at that address is a restore (same rule as products). Without full history the guard fails closed.
>
> — `adr/0003, Decision outcome, verbatim` · full text: [adr/0003-use-the-category-file-name-as-the-frozen-address-and-extend-the-git-address-guard.md](../adr/0003-use-the-category-file-name-as-the-frozen-address-and-extend-the-git-address-guard.md)

> **QG-2. Link permanence**
> - **When:** after a category has been published, the owner renames its file, or a new category takes a published category's address and gets a visible product, and a publication runs; or the owner renames only the category's name (spec AC-10, AC-11).
> - **Then:** in the first two cases "the publication is stopped, the live site stays on its last complete version", with a plain-Ukrainian reason saying a category's address never changes after its first publication and is never given to another category; in the third the same address opens the page with the new name. Correcting an address before first publication, and reusing an address while the new category holds no visible product, never stop a publication.
> - **How verify:** tests on a scratch git repository for the category guard: rename after publication stops; reuse with a visible product stops; reuse while empty or all-hidden passes; rename before first publication passes; empty-then-refill keeps the address; title rename passes; missing history fails closed. An e2e test that the catalog page is served at `/uk/catalog/` and `/en/catalog/` and each published category at `/<locale>/catalog/<address>/`.
>
> — `sad.md §10, QG-2, verbatim` · full text: [sad.md](../sad.md)

> **Risk:** The category guard adds history work to every build (checking which products pointed to a category at each commit); the Cloudflare clone may be shallow — **Mitigation:** Same fail-closed behaviour and history fetch as the product guard (product-page ADR-0003); watch build time against the 10-minute threshold (§7)
>
> — `sad.md §11, guard history risk, abridged` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

| Key | Type | Constraint | Notes |
|---|---|---|---|
| `slug` | string, `^[a-z0-9]+(?:-[a-z0-9]+)*$` | required, must equal the file name | PK = the **category address** under `/<locale>/catalog/<slug>/` (ADR-0002). **Semantics change:** the owner may correct it until the category is first published; from then on it is frozen and never reused by another category, guarded from git history (ADR-0003, AC-10). The schema itself is unchanged |

— `data-model.md §Entities, category, abridged` · full text: [data-model.md](../data-model.md)

| Lookup / ordering | Key | Query it serves |
|---|---|---|
| First published category addresses | derived from git history of `content/categories/` and `content/products/` on the deployed branch: per category lineage, the address it had at the first commit whose whole catalog passes the gate while a visible product points to it (`publishedCategories` over that commit's files) | Address guard: an address change after first publication, or another lineage at a first-published address while holding a visible product, stops the publication (F8, AC-10); a renamed title passes (AC-11). Fails closed without full history (ADR-0003) |

— `data-model.md §Indexes, abridged` · full text: [data-model.md](../data-model.md)

## API contract

Internal — no API surface. The site has no runtime endpoints (static export, repo ADR-0001).

## Acceptance criteria

### AC-10 — domain invariant

> **Given** a category whose page has already been published
> **When** the owner changes that category's address, or gives a new category an address another category has already published and makes a product in that new category visible, and the catalog is published
> **Then** the publication is stopped, the live site stays on its last complete version, and the reason says that a category's address never changes after its first publication and is never given to another category, ready to be shown to the business owner
>
> — `spec.md §5, AC-10, verbatim` · full text: [spec.md](../spec.md)

### AC-11 — domain invariant

> **Given** a published category that a social follower has the link to
> **When** the owner renames the category and the change is published
> **Then** the follower's link still opens the category page, which now shows the new name
>
> — `spec.md §5, AC-11, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Track category lineages over first-parent history of `content/categories/` (renames, modifications, restore-by-content), as the product guard does — `scripts/check-addresses.ts`
- [ ] Per commit, compute `publishedCategories` (from T2) over that commit's category and product files; record each lineage's first published address at the first commit whose catalog passes the gate — `scripts/check-addresses.ts`
- [ ] Reasons in plain Ukrainian: a lineage whose current file name differs from its first published address (name both addresses); a different lineage at a first-published address while it holds a visible product — `scripts/check-addresses.ts`
- [ ] Scratch-git-repo tests for every QG-2 case — `scripts/check-addresses.test.ts`

## Edge cases

| Case | Behaviour |
|---|---|
| Address corrected before first publication | Passes |
| Address changed after first publication | Stops; reason names old and new address |
| New category reuses a published address, all its products hidden | Passes |
| Same, once one of its products is visible | Stops |
| Category emptied and filled again | Same file, same address — passes |
| Only `title` renamed | Passes (AC-11) |
| Shallow clone / missing history | Fails closed, as for products |

## Definition of Done

- [ ] scratch-repo tests for all seven cases above pass
- [ ] `npm run validate` passes on this repository's real history
- [ ] product address checks unchanged (existing tests green)
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` + `npm test` clean
