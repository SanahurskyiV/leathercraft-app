---
id: T16
title: "Restore Latin-1 in the font subsets and check every content and message character against both fonts"
layer: "ui"
deps: []
blocks: []
acs: ["AC-07"]
files_hint: ["src/app/fonts/cormorant-garamond-600.woff2","src/app/fonts/montserrat-300-500.woff2","src/app/fonts.ts","src/lib/brand-fonts.test.ts"]
owner: "developer"
estimate: "S"
source: "review-2026-12-05 F3"
status: "done"
step: "COMMIT"
---

# T16 — Restore Latin-1 in the font subsets and check every content and message character against both fonts

> Follow-up from the independent review: [review-2026-12-05.md](../_review/review-2026-12-05.md) F3 (verdict: Fix now). The finding there carries the cited lines and the failure scenario.

## What and why

Both woff2 subsets lack the Latin-1 Supplement (é ü ½ ® …), and the font test checks only a hard-coded list. Re-subset from the same sources with U+00A0–00FF added (keep `lnum`, the Cyrillic range and the punctuation in use), then add a test that every character in `content/**` and `messages/*.json` is in both cmaps.

## Acceptance criteria

- AC-07 — [spec.md §5](../spec.md)

## Definition of Done

- [ ] `npm test` fails when any character in content/** or messages/*.json is missing from either woff2 cmap; both subsets carry U+00A0–00FF; `npm run check:brand-budget` passes
- [ ] `npm test`, `npm run lint`, `npm run typecheck` clean
