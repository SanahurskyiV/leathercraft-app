---
status: Accepted
owner: "developer (Architect)"
reviewers: ["Tech Lead"]
updated_at: "2026-12-04"
feature_size: "M"
ticket: "roadmap step 2 — product-page"
---

# 0003 — Use the product file name as the permanent page address and guard reuse in the publication gate

- **Status:** Accepted
- **Date:** 2026-12-04
- **Deciders:** developer, during the design walk

## Context

A product page address must never change after first publication and must never be given to another product (spec AC-11, §5 Product rules, CONTEXT.md invariant). Shared Instagram links and search results depend on it. The scaffold already makes the slug equal to the file name (`content/products/<slug>.json`). The catalog editor creates the file name from the slug at creation and does not rename files later. Its `slug` field stays an editable text field (`public/admin/config.yml`), so a later edit can make the field disagree with the file name; the content reader already rejects that mismatch.

## Decision drivers

- Spec AC-11: renames and price changes keep the address.
- Spec §5 Product rules: the address is never reused.
- Spec §2 goal 3: followers' shared links keep working.
- Existing convention: slug = file name, latin kebab-case, same in every locale.

## Considered options

1. **File name = address, fixed at creation. An address guard inside the publication gate checks git history for reuse and renames, in the Cloudflare build and in CI.** No extra field.
2. **A separate address field the owner may edit until first publication, plus a published-addresses register file.** Matches the spec's "correctable until first publication" exactly, but someone or something must keep the register up to date, and a build cannot commit.
3. **A generated code as the address (e.g. a short id).** Never collides, but the address carries no words for search or for people reading a shared link.

## Decision outcome

**Chosen:** Option 1. It reuses the convention the scaffold already enforces and needs only a history check. The guard is part of the publication gate (ADR-0001), so it blocks the Cloudflare build, not just the CI check. The build first fetches the full history when the clone is shallow; if the history can't be read, the gate fails closed and the publication stops. Correcting an address before first publication is done by deleting and recreating the hidden draft, a deliberate deviation recorded in sad.md §11.

## Consequences

**Positive**
- Addresses are readable and stay stable with nothing extra to maintain. A slug field edited away from its file name, a reused address or a renamed published file each stop the publication with a plain-Ukrainian reason.
- Reuse and renames are caught before they reach the live site, because the guard blocks the build.

**Negative**
- Fixing a typo in a draft's address means recreating the draft. The editor can't rename it.
- The guard needs full git history in both the Cloudflare build and CI (no shallow clone). If Cloudflare can't fetch it, every publication stops until the build setting is fixed: safe, but loud.

**Neutral**
- If address correction becomes common, Option 2 can be layered on later without changing existing addresses.

## Links

- Spec: [[../spec.md]] AC-11, §5 Product rules
- SAD: [[../sad.md]] §4 D, §5, §6, §8, §10, §11
- Related ADR: [[0001-gate-publication-on-content-validation-and-email-the-owner-via-the-ci-check]]
- Related ADR: [[0002-filter-hidden-products-in-the-content-layer-and-validate-only-visible-ones-strictly]]
