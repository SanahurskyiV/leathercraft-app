---
status: Accepted
owner: "developer (Architect)"
reviewers: ["Tech Lead"]
updated_at: "2026-12-04"
feature_size: "M"
ticket: "roadmap step 2 — product-page"
---

# 0002 — Filter hidden products in the content layer and validate only visible ones strictly

- **Status:** Accepted
- **Date:** 2026-12-04
- **Deciders:** developer, during the design walk

## Context

The spec adds a hidden flag (US-05). A hidden product must be absent from everything published, including the listings and the sitemap that later steps add (AC-05, §6.1). It may also be incomplete without stopping a publication (AC-14). Several later steps will read products: catalog, categories, SEO and the English version. Each could re-implement the visibility rule, and each would be one place it could break.

## Decision drivers

- Spec AC-05 and §6.1: a hidden product must be absent from everything published, not just unlinked.
- Spec AC-14 and §5 Product rules: hidden products are exempt from the publication rules.
- Architecture convention: only `src/lib/content/` reads `content/**`.

## Considered options

1. **One `visible` / `hidden` split in the content layer.** Hidden products get a lenient schema and are never returned by the public functions.
2. **A separate drafts folder for hidden products.** Hiding a product means moving its file, which breaks the file-name-as-address rule (ADR-0003) and the editor's identity of the entry.
3. **Each page or list filters hidden products itself.** Simple now, but every later step must remember the rule.

## Decision outcome

**Chosen:** Option 1. The rule lives in one function that every consumer already has to call, so "hidden means absent" can't be forgotten by a later step. The strict/lenient split keeps drafts editable.

## Consequences

**Positive**
- A single test proves no hidden product reaches any public function.
- Later steps (listings, sitemap, English) inherit the rule for free.

**Negative**
- The schema has two layers: a lenient base for every file and a strict one for visible products. That is more to read than one schema.
- The CMS config must still mirror the strict field list for the editor's own checks (step 7 obligation).

**Neutral**
- A future "scheduled publish" could reuse the same split.

## Links

- Spec: [[../spec.md]] US-05, AC-05, AC-14, §5 Product rules, §6.1
- SAD: [[../sad.md]] §4 C, §5
- Related ADR: [[0001-gate-publication-on-content-validation-and-email-the-owner-via-the-ci-check]]
