---
status: Accepted
owner: "developer (Architect)"
reviewers: ["Tech Lead"]
updated_at: "2026-12-05"
feature_size: "M"
ticket: "roadmap step 3 — catalog-browsing"
---

# 0003 — Use the category file name as the frozen address and extend the git address guard

- **Status:** Accepted
- **Date:** 2026-12-05
- **Deciders:** developer, during the design walk

## Context

A category's address is set by the owner when creating it, may be corrected until the category is first published (the first publication in which it holds a visible product), and from then on never changes, survives the category being emptied and filled again, and is never given to another category; renaming the category does not touch it (spec §5 Category address, AC-10, AC-11). A category without a visible product never stops a publication; an address it reuses is checked only once it gets its first visible product. Products already have this protection: `scripts/check-addresses.ts` follows each product file's git lineage along the deployed branch and stops the publication when a published address is renamed or reused, failing closed without full history (product-page ADR-0003).

## Decision drivers

- Quality goal 2 (Link permanence) and spec AC-10: the rule must be enforced at publication, not only by convention.
- Convention: the slug is the public identity and equals the file name; no numeric IDs.
- The spec allows correcting an address before first publication, so the rule cannot simply be "fixed at creation".

## Considered options

1. **Extend the git-history guard to categories** — the category file name is the address; the guard tracks category lineages and their first published address.
2. **A committed registry of published category addresses** — a file (like a lock file) lists every category address that has been published; the gate compares the current category files against it, with no history walk. Someone must add an entry after each first publication: a static build cannot commit, so the developer does it by hand, or a CI job commits it back.

## Decision outcome

**Chosen:** Option 1. It enforces AC-10 at the only point every change passes through (the publication gate), reuses tested lineage logic, allows correction before first publication, and needs no extra step after a publication. The registry would fall out of step with the site whenever an entry is not committed after a first publication, which is exactly when a broken link would go unnoticed. The guard decides "published" with the same pure `publishedCategories` function the pages use (ADR-0001), applied to each commit's files.

Rules for categories (mirroring products, with the spec's publication condition):

- **Published** = a commit on the deployed branch (first parent) whose whole catalog passes the publication rules and the address rules, and in which at least one visible product points to the category. The address the category has at that commit is its **first published address**.
- A category lineage whose current file name differs from its first published address → stop, with a plain-Ukrainian reason naming both addresses.
- A different category lineage at an address that was first published by another → stop, **only when it holds a visible product** at the checked commit; an empty or all-hidden category never stops a publication.
- Renaming a category (its `title`) never touches the address. Emptying and refilling keeps the file and so the address.
- Lineage = git rename/modify history; a re-added file with the content of any deleted version at that address is a restore (same rule as products). Without full history the guard fails closed.

## Consequences

**Positive**
- AC-10 and AC-11 hold regardless of how the content changed (editor, hand edit, revert).
- One guard, one fail-closed behaviour, one reason format for both kinds of address.

**Negative**
- `check-addresses.ts` grows a second collection and the "published" test now depends on which products point to the category at each commit — more history work per build.
- An owner who deletes a published category and recreates one at the same address with different content is stopped until the old file is restored (§11).

**Neutral**
- Forwarding a changed address (spec §8) would extend this guard to accept a recorded forward instead of stopping.

## Links

- Spec: [[../spec.md]] US-08, §5 Category address, AC-10, AC-11, §6.1 Broken shared link
- SAD: [[../sad.md]] §4 C
- Related ADR: [[0001-derive-listings-and-published-categories-in-the-content-layer]], [[0002-serve-the-catalog-and-categories-under-a-catalog-segment]]; product-page ADR-0001, ADR-0003
