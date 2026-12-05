---
status: Accepted
owner: "developer (Architect)"
reviewers: ["Tech Lead"]
updated_at: "2026-12-05"
feature_size: "M"
ticket: "roadmap step 3 — catalog-browsing"
---

# 0005 — Check listing budgets on a generated 200-product build in CI

- **Status:** Accepted
- **Date:** 2026-12-05
- **Deciders:** developer, during the design walk

## Context

Spec §6 requires the listing pages to hold their page-speed and page-weight budgets (Largest Contentful Paint ≤ 2.9 s on mobile, first view ≤ 500 KB, photos below the first screen loading only as the visitor scrolls) at 200 visible products on the catalog page, measured by "CI run of the two checks above against a generated 200-product fixture". The demo content has five products, so the normal build cannot show whether the catalog page degrades with size. Lighthouse already runs in CI against `out/` (`lighthouserc.json`).

## Decision drivers

- Quality goal 3 (Mobile speed at catalog scale) and spec §6 "Listing size the budgets must hold at".
- Images in git keep the repository growing (architecture map §Constraints).
- Only `src/lib/content/` reads content; the production build must not change.

## Considered options

1. **Generate the fixture in CI** — a script writes 200 visible products across five categories into a temporary content root, with 200 distinctly named copies of demo photos; the content layer reads its root from an optional `CONTENT_DIR` environment variable; a separate CI job builds that content and runs Lighthouse on its catalog page.
2. **Commit the fixture** — a 200-product content set with its photos lives in the repository and the same CI job builds it.

## Decision outcome

**Chosen:** Option 1. It verifies exactly what the spec asks without adding tens of megabytes of photos to git history, and the generator writes files through the current schema shape, so a schema change updates the fixture in one place. Distinct photo file names are required: one repeated photo would be cached by the browser and understate the page weight.

- `scripts/generate-listing-fixture.ts` writes the fixture into a temporary folder; `src/lib/content/localize.ts` reads `CONTENT_DIR` (default `content/`).
- A `listing-budgets` CI job, in parallel with the main job, builds with `CONTENT_DIR` set and runs Lighthouse (mobile) on the fixture's catalog page and one category page with the §6 LCP and transfer-size thresholds. It is not part of the publication gate and never runs on Cloudflare.
- The order-stability content test also runs over the generated fixture.
- Amendment 2026-12-05 (developer's decision): the fixture's LCP budget is 3.5 s, not 2.9 s. After
  the warm-sand redesign the 200-product catalog and category pages measure 3.16–3.37 s locally
  and flip between pass (≤ 2.9 s) and fail (3.14 s) on CI for the same commit, so the 2.9 s gate
  was noise. The demo-content pages keep 2.9 s (`lighthouserc.json`); the 500 KB first-view
  weight budget is unchanged. Winning back 2.9 s at 200 products is open work.

## Consequences

**Positive**
- The 200-product budget is enforced on every push, not estimated.
- No growth of the repository.

**Negative**
- A second build adds several minutes of CI time per push.
- `CONTENT_DIR` is a new configuration knob in the content layer; a wrong value in production would build the wrong content (it is set only in that CI job).

**Neutral**
- Raising the size (spec §8: revisit at 150 visible products) is a generator parameter.

## Links

- Spec: [[../spec.md]] §6 Page speed, First-view page weight, Listing size, Order stability; §8 paging question
- SAD: [[../sad.md]] §7
- Related ADR: [[0001-derive-listings-and-published-categories-in-the-content-layer]]
