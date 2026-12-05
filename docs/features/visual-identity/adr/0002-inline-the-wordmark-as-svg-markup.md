---
status: Accepted
owner: "developer (Architect)"
reviewers: ["Tech Lead"]
updated_at: "2026-12-04"
feature_size: "S"
ticket: "roadmap step — visual-identity"
---

# 0002 — Inline the wordmark as SVG markup

- **Status:** Accepted
- **Date:** 2026-12-04
- **Deciders:** developer, during the design walk

## Context

The header shows the owner's wordmark «PUNDYK» with «leathercraft» beneath, cream on terracotta (spec AC-01). AC-04 requires the brand name to show as text in a logo area of fixed size until the logo arrives, and to stay if it never does. A plain `<img>` cannot do this without client code: browsers show no alt text while an image loads, and text placed under a transparent image shows through it. The owner has not exported the logo yet (spec §8 OQ 1), so the format we ask her for depends on this decision.

## Decision drivers

- Spec AC-01, AC-02, AC-04: the logo on the first screen; no overlap or movement while assets load.
- Spec §6: fonts plus the logo ≤ 150 KB; CLS ≤ 0.1.
- Spec §6.1: the logo's commercial typeface is never embedded.
- §2 / CLAUDE.md: client components only for small interactivity; every other part is a server component.

## Considered options

1. **Inline SVG markup** — the wordmark is rendered into every page's HTML as SVG paths, coloured through `currentColor` from a token, with the brand name as its accessible name.
2. **An image file plus a load-aware client island** — a hashed logo file in a fixed-size box; a small client component hides the text name on `load` and keeps it on `error`.

## Decision outcome

**Chosen:** Option 1. The logo arrives with the HTML, so it cannot load late or fail, and AC-04's text fallback remains only for a build without the logo. `sdd:implement` still waits for the owner's files (spec §8 OQ 1). The header stays a server component with no JavaScript, on every page including both "page not found" views. One SVG source gives both the cream and the terracotta wordmark through `currentColor`.

## Consequences

**Positive**
- No request, no layout movement and no client JavaScript for the logo.
- One source file serves both colour variants; the colours stay tokens (ADR-0003).
- Without the logo, the logo area shows the brand name as text in the heading typeface, at the same fixed size: the AC-04 fallback. It does not replace the owner's files.

**Negative**
- The owner must provide an SVG with the lettering converted to outlines (no embedded font). Her design tool may only export SVG on a paid plan; otherwise a PNG export has to be traced into vectors. This changes the request in spec §8 OQ 1 (see SAD §11).
- The SVG bytes repeat in every page's HTML instead of being cached once. At a few KB for an outlined wordmark this is small, and §10 QG-1 counts it inside the 150 KB budget.
- The spec §6 measurement "e2e with … the logo request blocked" no longer applies, because there is no logo request. The e2e checks the text fallback with the SVG absent instead (SAD §10 QG-2), and spec §6 and AC-04 are worded accordingly.

**Neutral**
- Moving to option 2 later only changes the inner part of the logo component; the fixed-size logo area and the header do not change.

## Links

- Spec: [[../spec.md]] AC-01, AC-02, AC-04, §6, §6.1, §8 OQ 1
- SAD: [[../sad.md]] §4, §5, §10 QG-2, §11
- Related ADR: [[0004-render-one-prop-driven-site-frame-in-both-not-found-views]]
