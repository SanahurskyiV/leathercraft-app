---
id: T23
title: "Serve the unused Latin-1 glyphs from on-demand font files"
layer: "ui"
deps: ["T16"]
blocks: []
acs: ["AC-04", "AC-07"]
files_hint: ["src/app/fonts/","src/app/fonts.ts","src/app/globals.css","src/lib/brand-fonts.test.ts","e2e/first-screen.spec.ts"]
owner: "developer"
estimate: "S"
source: "review-2026-12-05-2 N1"
status: "done"
step: "COMMIT"
---

# T23 — Serve the unused Latin-1 glyphs from on-demand font files

> Follow-up from the re-review: [review-2026-12-05-2.md](../_review/review-2026-12-05-2.md) N1 (verdict: Fix now; the 2.9 s product-page LCP budget stays).

## What and why

Restoring the Latin-1 Supplement (T16) grew the preloaded fonts to 54.9 KB and pushed the product page's simulated LCP to 2733–2860 ms. No current content uses those glyphs except the no-break space, «, » and ×. Split each typeface into its main subset (preloaded) and a Latin-1 file declared as a second next/font face with `unicode-range` and `preload: false`, placed first in the typeface token so it only serves its own characters.

## Acceptance criteria

- AC-04 — [spec.md §5](../spec.md)
- AC-07 — [spec.md §5](../spec.md)

## Definition of Done

- [x] `npm test` checks that the main and Latin-1 files split the declared unicode-range exactly, both faces declare the same range, and every character in content/** and messages/*.json is covered
- [x] e2e: the product page downloads only the two main font files; appending é, ü, ½, ® loads both Latin-1 faces
- [x] `npm run check:brand-budget` passes; Lighthouse product page within 2.9 s (local 2594–2626 ms, CLS 0)
- [x] `npm test`, `npm run lint`, `npm run typecheck` clean
